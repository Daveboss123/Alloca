module alloca::protocol;

use std::string::String;
use sui::balance::{Self, Balance};
use sui::clock::Clock;
use sui::coin::{Self, Coin};
use sui::event;
use sui::sui::SUI;
use sui::table::{Self, Table};

const E_NOT_MERCHANT: u64 = 1;
const E_DROP_INACTIVE: u64 = 2;
const E_INVALID_DROP_STATE: u64 = 3;
const E_INVALID_CONFIG: u64 = 4;
const E_DROP_SOLD_OUT: u64 = 5;
const E_PERMIT_AGENT_MISMATCH: u64 = 6;
const E_PERMIT_CUSTOMER_MISMATCH: u64 = 7;
const E_PERMIT_DROP_MISMATCH: u64 = 8;
const E_PERMIT_REVOKED: u64 = 9;
const E_PERMIT_EXPIRED: u64 = 10;
const E_PERMIT_USAGE_EXHAUSTED: u64 = 11;
const E_PRICE_LIMIT_EXCEEDED: u64 = 12;
const E_ACTIVE_RESERVATION_EXISTS: u64 = 13;
const E_CUSTOMER_CLAIM_LIMIT_REACHED: u64 = 14;
const E_RESERVATION_NOT_FOUND: u64 = 15;
const E_RESERVATION_EXPIRED: u64 = 16;
const E_RESERVATION_NOT_EXPIRED: u64 = 17;
const E_NOT_CUSTOMER: u64 = 18;
const E_PAYMENT_INSUFFICIENT: u64 = 19;
const E_PAYMENT_NOT_EXACT: u64 = 20;
const E_NO_PROCEEDS: u64 = 21;
const E_EXPIRY_CLEANUP_REQUIRED: u64 = 22;
const E_INVALID_PERMIT: u64 = 23;
const E_SUPPLY_BELOW_ALLOCATED: u64 = 24;
const E_CAP_REDUCTION_WITH_HOLDS: u64 = 25;
const E_INVENTORY_INVARIANT: u64 = 26;

const DRAFT: u8 = 0;
const ACTIVE: u8 = 1;
const PAUSED: u8 = 2;
const CLOSED: u8 = 3;
const HELD: u8 = 0;
const EXPIRED: u8 = 1;
const RELEASED: u8 = 2;
const PURCHASED: u8 = 3;
const MAX_U64: u64 = 18446744073709551615;

public struct Registry has key {
    id: UID,
    drops: Table<u64, ID>,
}

public struct Drop has key {
    id: UID,
    merchant: address,
    payout: address,
    name: String,
    description: String,
    image_uri: String,
    price: u64,
    supply: u64,
    sold: u64,
    held: u64,
    customer_cap: u64,
    hold_ms: u64,
    state: u8,
    proceeds: Balance<SUI>,
    active_holds: Table<address, u64>,
    reservations: Table<u64, Reservation>,
    purchases: Table<address, u64>,
}

public struct AgentPermit has key {
    id: UID,
    customer: address,
    agent: address,
    drop_id: ID,
    expires_at_ms: u64,
    max_price: u64,
    usage_limit: u64,
    used: u64,
    revoked: bool,
}

public struct Reservation has copy, drop, store {
    number: u64,
    customer: address,
    drop_id: ID,
    agent: address,
    permit_id: ID,
    created_at_ms: u64,
    expires_at_ms: u64,
    price: u64,
    state: u8,
    settled_at_ms: Option<u64>,
    receipt_id: Option<ID>,
}

public struct Receipt has key {
    id: UID,
    drop_id: ID,
    reservation_number: u64,
    customer: address,
    merchant: address,
    amount: u64,
    purchased_at_ms: u64,
}

public struct DropCreated has copy, drop { drop_id: ID, merchant: address, payout: address, number: u64 }
public struct DropUpdated has copy, drop { drop_id: ID, merchant: address, price: u64, supply: u64, customer_cap: u64, hold_ms: u64 }
public struct DropStateChanged has copy, drop { drop_id: ID, merchant: address, previous: u8, state: u8 }
public struct PermitCreated has copy, drop { permit_id: ID, drop_id: ID, customer: address, agent: address, expires_at_ms: u64, max_price: u64, usage_limit: u64 }
public struct PermitRevoked has copy, drop { permit_id: ID, drop_id: ID, customer: address }
public struct ReservationCreated has copy, drop { drop_id: ID, number: u64, customer: address, agent: address, permit_id: ID, created_at_ms: u64, expires_at_ms: u64, price: u64 }
public struct ReservationExpired has copy, drop { drop_id: ID, number: u64, customer: address, released_by: address, released_at_ms: u64 }
public struct ReservationReleased has copy, drop { drop_id: ID, number: u64, customer: address, released_at_ms: u64 }
public struct PurchaseCompleted has copy, drop { drop_id: ID, number: u64, receipt_id: ID, customer: address, merchant: address, amount: u64, purchased_at_ms: u64 }
public struct ProceedsWithdrawn has copy, drop { drop_id: ID, merchant: address, payout: address, amount: u64 }

fun init(ctx: &mut TxContext) {
    transfer::share_object(Registry { id: object::new(ctx), drops: table::new(ctx) });
}

public entry fun create_drop(
    registry: &mut Registry,
    name: String,
    description: String,
    image_uri: String,
    price: u64,
    supply: u64,
    customer_cap: u64,
    hold_ms: u64,
    payout: address,
    ctx: &mut TxContext,
) {
    validate_config(&name, &description, &image_uri, price, supply, customer_cap, hold_ms);
    assert!(payout != @0x0, E_INVALID_CONFIG);
    let merchant = ctx.sender();
    let drop = Drop {
        id: object::new(ctx), merchant, payout, name, description, image_uri, price, supply,
        sold: 0, held: 0, customer_cap, hold_ms, state: DRAFT, proceeds: balance::zero(),
        active_holds: table::new(ctx), reservations: table::new(ctx), purchases: table::new(ctx),
    };
    let drop_id = object::id(&drop);
    let number = registry.drops.length() + 1;
    registry.drops.add(number, drop_id);
    transfer::share_object(drop);
    event::emit(DropCreated { drop_id, merchant, payout, number });
}

public entry fun update_drop(
    drop: &mut Drop,
    name: String,
    description: String,
    image_uri: String,
    price: u64,
    supply: u64,
    customer_cap: u64,
    hold_ms: u64,
    ctx: &TxContext,
) {
    require_merchant(drop, ctx);
    assert!(drop.state != CLOSED, E_INVALID_DROP_STATE);
    validate_config(&name, &description, &image_uri, price, supply, customer_cap, hold_ms);
    assert!(supply >= drop.sold + drop.held, E_SUPPLY_BELOW_ALLOCATED);
    assert!(drop.held == 0 || customer_cap >= drop.customer_cap, E_CAP_REDUCTION_WITH_HOLDS);
    drop.name = name;
    drop.description = description;
    drop.image_uri = image_uri;
    drop.price = price;
    drop.supply = supply;
    drop.customer_cap = customer_cap;
    drop.hold_ms = hold_ms;
    event::emit(DropUpdated { drop_id: object::id(drop), merchant: drop.merchant, price, supply, customer_cap, hold_ms });
}

public entry fun activate_drop(drop: &mut Drop, ctx: &TxContext) {
    require_merchant(drop, ctx);
    assert!(drop.state == DRAFT || drop.state == PAUSED, E_INVALID_DROP_STATE);
    set_state(drop, ACTIVE);
}

public entry fun pause_drop(drop: &mut Drop, ctx: &TxContext) {
    require_merchant(drop, ctx);
    assert!(drop.state == ACTIVE, E_INVALID_DROP_STATE);
    set_state(drop, PAUSED);
}

public entry fun close_drop(drop: &mut Drop, ctx: &TxContext) {
    require_merchant(drop, ctx);
    assert!(drop.state != CLOSED, E_INVALID_DROP_STATE);
    set_state(drop, CLOSED);
}

public entry fun create_permit(
    drop: &Drop,
    agent: address,
    expires_at_ms: u64,
    max_price: u64,
    usage_limit: u64,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    let customer = ctx.sender();
    assert!(agent != @0x0 && agent != customer && usage_limit > 0, E_INVALID_PERMIT);
    assert!(expires_at_ms > clock.timestamp_ms(), E_PERMIT_EXPIRED);
    let drop_id = object::id(drop);
    let permit = AgentPermit {
        id: object::new(ctx), customer, agent, drop_id, expires_at_ms,
        max_price, usage_limit, used: 0, revoked: false,
    };
    let permit_id = object::id(&permit);
    transfer::share_object(permit);
    event::emit(PermitCreated { permit_id, drop_id, customer, agent, expires_at_ms, max_price, usage_limit });
}

public entry fun revoke_permit(permit: &mut AgentPermit, ctx: &TxContext) {
    assert!(ctx.sender() == permit.customer, E_NOT_CUSTOMER);
    assert!(!permit.revoked, E_PERMIT_REVOKED);
    permit.revoked = true;
    event::emit(PermitRevoked { permit_id: object::id(permit), drop_id: permit.drop_id, customer: permit.customer });
}

public entry fun reserve(drop: &mut Drop, permit: &mut AgentPermit, customer: address, clock: &Clock, ctx: &TxContext) {
    let agent = ctx.sender();
    let drop_id = object::id(drop);
    let now = clock.timestamp_ms();
    assert!(drop.state == ACTIVE, E_DROP_INACTIVE);
    assert!(permit.agent == agent, E_PERMIT_AGENT_MISMATCH);
    assert!(permit.customer == customer, E_PERMIT_CUSTOMER_MISMATCH);
    assert!(permit.drop_id == drop_id, E_PERMIT_DROP_MISMATCH);
    assert!(!permit.revoked, E_PERMIT_REVOKED);
    assert!(now < permit.expires_at_ms, E_PERMIT_EXPIRED);
    assert!(drop.price <= permit.max_price, E_PRICE_LIMIT_EXCEEDED);
    assert!(permit.used < permit.usage_limit, E_PERMIT_USAGE_EXHAUSTED);
    if (drop.active_holds.contains(customer)) {
        let existing = drop.reservations.borrow(*drop.active_holds.borrow(customer));
        assert!(now >= existing.expires_at_ms, E_ACTIVE_RESERVATION_EXISTS);
        abort E_EXPIRY_CLEANUP_REQUIRED
    };
    assert!(purchase_count(drop, customer) < drop.customer_cap, E_CUSTOMER_CLAIM_LIMIT_REACHED);
    assert!(drop.supply - drop.sold > drop.held, E_DROP_SOLD_OUT);
    assert!(drop.hold_ms <= MAX_U64 - now, E_INVALID_CONFIG);

    let number = drop.reservations.length() + 1;
    let expires_at_ms = now + drop.hold_ms;
    let permit_id = object::id(permit);
    let price = drop.price;
    drop.reservations.add(number, Reservation {
        number, customer, drop_id, agent, permit_id, created_at_ms: now, expires_at_ms,
        price, state: HELD, settled_at_ms: option::none(), receipt_id: option::none(),
    });
    drop.active_holds.add(customer, number);
    drop.held = drop.held + 1;
    permit.used = permit.used + 1;
    event::emit(ReservationCreated { drop_id, number, customer, agent, permit_id, created_at_ms: now, expires_at_ms, price });
}

public entry fun release_expired(drop: &mut Drop, customer: address, number: u64, clock: &Clock, ctx: &TxContext) {
    let reservation = active_reservation(drop, customer, number);
    let now = clock.timestamp_ms();
    assert!(now >= reservation.expires_at_ms, E_RESERVATION_NOT_EXPIRED);
    settle(drop, customer, number, EXPIRED, now, option::none());
    event::emit(ReservationExpired { drop_id: object::id(drop), number, customer, released_by: ctx.sender(), released_at_ms: now });
}

public entry fun release_own(drop: &mut Drop, number: u64, clock: &Clock, ctx: &TxContext) {
    let customer = ctx.sender();
    let reservation = customer_reservation(drop, customer, number);
    let now = clock.timestamp_ms();
    assert!(now < reservation.expires_at_ms, E_RESERVATION_EXPIRED);
    settle(drop, customer, number, RELEASED, now, option::none());
    event::emit(ReservationReleased { drop_id: object::id(drop), number, customer, released_at_ms: now });
}

public entry fun purchase(drop: &mut Drop, number: u64, payment: Coin<SUI>, clock: &Clock, ctx: &mut TxContext) {
    let customer = ctx.sender();
    let reservation = customer_reservation(drop, customer, number);
    assert!(drop.state == ACTIVE || drop.state == PAUSED || drop.state == CLOSED, E_INVALID_DROP_STATE);
    let now = clock.timestamp_ms();
    assert!(now < reservation.expires_at_ms, E_RESERVATION_EXPIRED);
    let amount = reservation.price;
    let paid = payment.value();
    assert!(paid >= amount, E_PAYMENT_INSUFFICIENT);
    assert!(paid == amount, E_PAYMENT_NOT_EXACT);
    let count = purchase_count(drop, customer);
    assert!(count < drop.customer_cap, E_CUSTOMER_CLAIM_LIMIT_REACHED);
    assert!(drop.sold < drop.supply && drop.held <= drop.supply - drop.sold, E_INVENTORY_INVARIANT);
    let drop_id = object::id(drop);
    let merchant = drop.merchant;
    let receipt = Receipt { id: object::new(ctx), drop_id, reservation_number: number, customer, merchant, amount, purchased_at_ms: now };
    let receipt_id = object::id(&receipt);
    settle(drop, customer, number, PURCHASED, now, option::some(receipt_id));
    drop.sold = drop.sold + 1;
    if (count == 0) {
        drop.purchases.add(customer, 1);
    } else {
        *drop.purchases.borrow_mut(customer) = count + 1;
    };
    drop.proceeds.join(coin::into_balance(payment));
    transfer::transfer(receipt, customer);
    event::emit(PurchaseCompleted { drop_id, number, receipt_id, customer, merchant, amount, purchased_at_ms: now });
}

public entry fun withdraw_proceeds(drop: &mut Drop, ctx: &mut TxContext) {
    require_merchant(drop, ctx);
    let amount = drop.proceeds.value();
    assert!(amount > 0, E_NO_PROCEEDS);
    let coin = coin::take(&mut drop.proceeds, amount, ctx);
    transfer::public_transfer(coin, drop.payout);
    event::emit(ProceedsWithdrawn { drop_id: object::id(drop), merchant: drop.merchant, payout: drop.payout, amount });
}

fun require_merchant(drop: &Drop, ctx: &TxContext) {
    assert!(drop.merchant == ctx.sender(), E_NOT_MERCHANT);
}

fun validate_config(name: &String, description: &String, image_uri: &String, price: u64, supply: u64, cap: u64, hold_ms: u64) {
    assert!(name.length() > 0 && name.length() <= 120 && description.length() <= 1024 && image_uri.length() <= 512, E_INVALID_CONFIG);
    assert!(price > 0 && supply > 0 && cap > 0 && hold_ms > 0, E_INVALID_CONFIG);
}

fun set_state(drop: &mut Drop, state: u8) {
    let previous = drop.state;
    drop.state = state;
    event::emit(DropStateChanged { drop_id: object::id(drop), merchant: drop.merchant, previous, state });
}

fun purchase_count(drop: &Drop, customer: address): u64 {
    if (drop.purchases.contains(customer)) { *drop.purchases.borrow(customer) } else { 0 }
}

fun active_reservation(drop: &Drop, customer: address, number: u64): &Reservation {
    assert!(drop.active_holds.contains(customer), E_RESERVATION_NOT_FOUND);
    assert!(*drop.active_holds.borrow(customer) == number, E_RESERVATION_NOT_FOUND);
    let reservation = drop.reservations.borrow(number);
    assert!(reservation.state == HELD && reservation.customer == customer && reservation.drop_id == object::id(drop), E_INVENTORY_INVARIANT);
    reservation
}

fun customer_reservation(drop: &Drop, customer: address, number: u64): &Reservation {
    assert!(drop.reservations.contains(number), E_RESERVATION_NOT_FOUND);
    assert!(drop.reservations.borrow(number).customer == customer, E_NOT_CUSTOMER);
    active_reservation(drop, customer, number)
}

fun settle(drop: &mut Drop, customer: address, number: u64, state: u8, now: u64, receipt_id: Option<ID>) {
    assert!(drop.held > 0, E_INVENTORY_INVARIANT);
    let _ = drop.active_holds.remove(customer);
    drop.held = drop.held - 1;
    let reservation = drop.reservations.borrow_mut(number);
    reservation.state = state;
    reservation.settled_at_ms = option::some(now);
    reservation.receipt_id = receipt_id;
}

#[test_only]
public fun init_for_testing(ctx: &mut TxContext) { init(ctx); }

#[test_only]
public fun drop_for_testing(drop: &Drop): (u64, u64, u64, u64, u8) {
    (drop.supply, drop.held, drop.sold, drop.proceeds.value(), drop.state)
}

#[test_only]
public fun reservation_for_testing(drop: &Drop, number: u64): (u8, u64, u64, Option<ID>) {
    let r = drop.reservations.borrow(number);
    (r.state, r.price, r.expires_at_ms, r.receipt_id)
}

#[test_only]
public fun permit_for_testing(permit: &AgentPermit): (address, address, ID, u64, u64, u64, u64, bool) {
    (permit.customer, permit.agent, permit.drop_id, permit.expires_at_ms, permit.max_price, permit.usage_limit, permit.used, permit.revoked)
}

#[test_only]
public fun receipt_for_testing(receipt: &Receipt): (ID, u64, address, address, u64, u64) {
    (receipt.drop_id, receipt.reservation_number, receipt.customer, receipt.merchant, receipt.amount, receipt.purchased_at_ms)
}

#[test_only]
public fun purchase_count_for_testing(drop: &Drop, customer: address): u64 { purchase_count(drop, customer) }
