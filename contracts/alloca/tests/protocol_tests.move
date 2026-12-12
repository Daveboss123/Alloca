#[test_only]
module alloca::protocol_tests;

use std::string;
use alloca::protocol::{Self, AgentPermit, Drop, Receipt, Registry};
use sui::clock::{Self, Clock};
use sui::coin::{Self, Coin};
use sui::sui::SUI;
use sui::test_scenario::{Self, Scenario};

const MERCHANT: address = @0x101;
const PAYOUT: address = @0x102;
const CUSTOMER: address = @0x201;
const CUSTOMER_2: address = @0x202;
const AGENT: address = @0x301;
const AGENT_2: address = @0x302;
const OTHER: address = @0x401;
const PRICE: u64 = 10;
const HOLD: u64 = 50;
const PERMIT_EXPIRY: u64 = 1000;

fun create(s: &mut Scenario, supply: u64, cap: u64): ID {
    s.next_tx(MERCHANT);
    let mut registry = s.take_shared<Registry>();
    protocol::create_drop(&mut registry, string::utf8(b"Yeti Flurry Collection"), string::utf8(b"Limited release"), string::utf8(b""), PRICE, supply, cap, HOLD, PAYOUT, s.ctx());
    test_scenario::return_shared(registry);
    s.next_tx(MERCHANT);
    // Discover the object without consuming the next transaction's shared input.
    test_scenario::most_recent_id_shared<Drop>().destroy_some()
}

fun terms(drop: &mut Drop, price: u64, supply: u64, cap: u64, ctx: &TxContext) {
    protocol::update_drop(drop, string::utf8(b"Updated collection"), string::utf8(b""), string::utf8(b""), price, supply, cap, HOLD, ctx);
}

fun permit(s: &mut Scenario, c: &Clock, drop_id: ID, customer: address, agent: address, max_price: u64, uses: u64): ID {
    s.next_tx(customer);
    let drop = s.take_shared_by_id<Drop>(drop_id);
    protocol::create_permit(&drop, agent, PERMIT_EXPIRY, max_price, uses, c, s.ctx());
    test_scenario::return_shared(drop);
    s.next_tx(customer);
    test_scenario::most_recent_id_shared<AgentPermit>().destroy_some()
}

fun bootstrap(supply: u64, cap: u64, max_price: u64, uses: u64): (Scenario, Clock, ID, ID) {
    let mut s = test_scenario::begin(MERCHANT);
    protocol::init_for_testing(s.ctx());
    let c = clock::create_for_testing(s.ctx());
    let d = create(&mut s, supply, cap);
    let mut drop = s.take_shared_by_id<Drop>(d);
    protocol::activate_drop(&mut drop, s.ctx());
    test_scenario::return_shared(drop);
    let p = permit(&mut s, &c, d, CUSTOMER, AGENT, max_price, uses);
    (s, c, d, p)
}

fun reserve(s: &mut Scenario, c: &Clock, d: ID, p: ID, agent: address, customer: address) {
    s.next_tx(agent);
    let mut drop = s.take_shared_by_id<Drop>(d);
    let mut permit = s.take_shared_by_id<AgentPermit>(p);
    protocol::reserve(&mut drop, &mut permit, customer, c, s.ctx());
    test_scenario::return_shared(permit);
    test_scenario::return_shared(drop);
}

fun expire(s: &mut Scenario, c: &Clock, d: ID, n: u64) {
    s.next_tx(OTHER);
    let mut drop = s.take_shared_by_id<Drop>(d);
    protocol::release_expired(&mut drop, CUSTOMER, n, c, s.ctx());
    test_scenario::return_shared(drop);
}

fun buy(s: &mut Scenario, c: &Clock, d: ID, who: address, n: u64, paid: u64) {
    s.next_tx(who);
    let mut drop = s.take_shared_by_id<Drop>(d);
    let payment = coin::mint_for_testing<SUI>(paid, s.ctx());
    protocol::purchase(&mut drop, n, payment, c, s.ctx());
    test_scenario::return_shared(drop);
}

fun revoke(s: &mut Scenario, p: ID, who: address) {
    s.next_tx(who);
    let mut permit = s.take_shared_by_id<AgentPermit>(p);
    protocol::revoke_permit(&mut permit, s.ctx());
    test_scenario::return_shared(permit);
}

fun counts(s: &mut Scenario, d: ID, supply: u64, held: u64, sold: u64, proceeds: u64, state: u8) {
    s.next_tx(OTHER);
    let drop = s.take_shared_by_id<Drop>(d);
    let (a, b, c, e, f) = protocol::drop_for_testing(&drop);
    assert!(a == supply && b == held && c == sold && e == proceeds && f == state);
    test_scenario::return_shared(drop);
}

fun done(s: Scenario, c: Clock) {
    clock::destroy_for_testing(c);
    s.end();
}

#[test]
fun checkout_survives_revocation_price_update_pause_and_close() {
    let (mut s, c, d, p) = bootstrap(12, 1, PRICE, 1);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    counts(&mut s, d, 12, 1, 0, 0, 1);
    revoke(&mut s, p, CUSTOMER);
    s.next_tx(MERCHANT);
    let mut drop = s.take_shared_by_id<Drop>(d);
    terms(&mut drop, PRICE + 1, 13, 1, s.ctx());
    protocol::pause_drop(&mut drop, s.ctx());
    protocol::activate_drop(&mut drop, s.ctx());
    protocol::close_drop(&mut drop, s.ctx());
    test_scenario::return_shared(drop);
    buy(&mut s, &c, d, CUSTOMER, 1, PRICE);
    counts(&mut s, d, 13, 0, 1, PRICE, 3);
    s.next_tx(CUSTOMER);
    let receipt = s.take_from_sender<Receipt>();
    let (drop_id, number, customer, merchant, amount, timestamp) = protocol::receipt_for_testing(&receipt);
    let drop = s.take_shared_by_id<Drop>(d);
    let (state, locked_price, expiry, receipt_id) = protocol::reservation_for_testing(&drop, 1);
    assert!(drop_id == d && number == 1 && customer == CUSTOMER && merchant == MERCHANT && amount == PRICE && timestamp == 0);
    assert!(state == 3 && locked_price == PRICE && expiry == HOLD && receipt_id.destroy_some() == object::id(&receipt));
    assert!(protocol::purchase_count_for_testing(&drop, CUSTOMER) == 1);
    assert!(protocol::purchase_count_for_testing(&drop, CUSTOMER_2) == 0);
    s.return_to_sender(receipt);
    test_scenario::return_shared(drop);
    s.next_tx(MERCHANT);
    let mut drop = s.take_shared_by_id<Drop>(d);
    protocol::withdraw_proceeds(&mut drop, s.ctx());
    test_scenario::return_shared(drop);
    s.next_tx(PAYOUT);
    let coin = s.take_from_sender<Coin<SUI>>();
    assert!(coin::burn_for_testing(coin) == PRICE);
    counts(&mut s, d, 13, 0, 1, 0, 3);
    done(s, c);
}

#[test]
fun expiry_preserves_permit_use_and_allows_a_new_hold() {
    let (mut s, mut c, d, p) = bootstrap(1, 1, PRICE, 2);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    clock::increment_for_testing(&mut c, HOLD);
    expire(&mut s, &c, d, 1);
    counts(&mut s, d, 1, 0, 0, 0, 1);
    s.next_tx(OTHER);
    let drop = s.take_shared_by_id<Drop>(d);
    let (state, locked_price, expires_at, receipt) = protocol::reservation_for_testing(&drop, 1);
    assert!(state == 1 && locked_price == PRICE && expires_at == HOLD && receipt.is_none());
    let permit = s.take_shared_by_id<AgentPermit>(p);
    let (customer, agent, scoped_drop, expires_at, ceiling, uses, used, revoked) = protocol::permit_for_testing(&permit);
    assert!(customer == CUSTOMER && agent == AGENT && scoped_drop == d && expires_at == PERMIT_EXPIRY && ceiling == PRICE && uses == 2 && used == 1 && !revoked);
    test_scenario::return_shared(permit);
    test_scenario::return_shared(drop);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    counts(&mut s, d, 1, 1, 0, 0, 1);
    s.next_tx(CUSTOMER);
    let mut drop = s.take_shared_by_id<Drop>(d);
    protocol::release_own(&mut drop, 2, &c, s.ctx());
    let (state, _, _, _) = protocol::reservation_for_testing(&drop, 2);
    assert!(state == 2);
    test_scenario::return_shared(drop);
    counts(&mut s, d, 1, 0, 0, 0, 1);
    done(s, c);
}

#[test]
fun distinct_customers_reserve_distinct_units() {
    let (mut s, c, d, p) = bootstrap(2, 1, PRICE, 1);
    let other_p = permit(&mut s, &c, d, CUSTOMER_2, AGENT_2, PRICE, 1);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    reserve(&mut s, &c, d, other_p, AGENT_2, CUSTOMER_2);
    counts(&mut s, d, 2, 2, 0, 0, 1);
    buy(&mut s, &c, d, CUSTOMER_2, 2, PRICE);
    counts(&mut s, d, 2, 1, 1, PRICE, 1);
    done(s, c);
}

#[test, expected_failure(abort_code = 1, location = alloca::protocol)]
fun nonmerchant_cannot_pause() {
    let (mut s, c, d, _) = bootstrap(1, 1, PRICE, 1);
    s.next_tx(OTHER);
    let mut drop = s.take_shared_by_id<Drop>(d);
    protocol::pause_drop(&mut drop, s.ctx());
    test_scenario::return_shared(drop);
    done(s, c);
}

#[test, expected_failure(abort_code = 1, location = alloca::protocol)]
fun nonmerchant_cannot_close() {
    let (mut s, c, d, _) = bootstrap(1, 1, PRICE, 1);
    s.next_tx(OTHER);
    let mut drop = s.take_shared_by_id<Drop>(d);
    protocol::close_drop(&mut drop, s.ctx());
    test_scenario::return_shared(drop);
    done(s, c);
}

#[test, expected_failure(abort_code = 1, location = alloca::protocol)]
fun nonmerchant_cannot_reprice() {
    let (mut s, c, d, _) = bootstrap(1, 1, PRICE, 1);
    s.next_tx(OTHER);
    let mut drop = s.take_shared_by_id<Drop>(d);
    terms(&mut drop, PRICE + 1, 1, 1, s.ctx());
    test_scenario::return_shared(drop);
    done(s, c);
}

#[test, expected_failure(abort_code = 1, location = alloca::protocol)]
fun even_payout_recipient_cannot_withdraw() {
    let (mut s, c, d, p) = bootstrap(1, 1, PRICE, 1);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    buy(&mut s, &c, d, CUSTOMER, 1, PRICE);
    s.next_tx(PAYOUT);
    let mut drop = s.take_shared_by_id<Drop>(d);
    protocol::withdraw_proceeds(&mut drop, s.ctx());
    test_scenario::return_shared(drop);
    done(s, c);
}

#[test, expected_failure(abort_code = 2, location = alloca::protocol)]
fun paused_drop_stops_new_holds() {
    let (mut s, c, d, p) = bootstrap(1, 1, PRICE, 1);
    s.next_tx(MERCHANT);
    let mut drop = s.take_shared_by_id<Drop>(d);
    protocol::pause_drop(&mut drop, s.ctx());
    test_scenario::return_shared(drop);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    done(s, c);
}

#[test, expected_failure(abort_code = 3, location = alloca::protocol)]
fun close_is_terminal() {
    let (mut s, c, d, _) = bootstrap(1, 1, PRICE, 1);
    s.next_tx(MERCHANT);
    let mut drop = s.take_shared_by_id<Drop>(d);
    protocol::close_drop(&mut drop, s.ctx());
    protocol::activate_drop(&mut drop, s.ctx());
    test_scenario::return_shared(drop);
    done(s, c);
}

#[test, expected_failure(abort_code = 5, location = alloca::protocol)]
fun final_unit_cannot_be_reserved_by_a_second_customer() {
    let (mut s, c, d, p) = bootstrap(1, 1, PRICE, 1);
    let other_p = permit(&mut s, &c, d, CUSTOMER_2, AGENT_2, PRICE, 1);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    reserve(&mut s, &c, d, other_p, AGENT_2, CUSTOMER_2);
    done(s, c);
}

#[test, expected_failure(abort_code = 6, location = alloca::protocol)]
fun wrong_agent_cannot_reserve() {
    let (mut s, c, d, p) = bootstrap(1, 1, PRICE, 1);
    reserve(&mut s, &c, d, p, AGENT_2, CUSTOMER);
    done(s, c);
}

#[test, expected_failure(abort_code = 7, location = alloca::protocol)]
fun wrong_customer_cannot_be_substituted() {
    let (mut s, c, d, p) = bootstrap(1, 1, PRICE, 1);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER_2);
    done(s, c);
}

#[test, expected_failure(abort_code = 8, location = alloca::protocol)]
fun wrong_drop_cannot_be_substituted() {
    let (mut s, c, _, p) = bootstrap(1, 1, PRICE, 1);
    let d2 = create(&mut s, 1, 1);
    let mut d = s.take_shared_by_id<Drop>(d2);
    protocol::activate_drop(&mut d, s.ctx());
    test_scenario::return_shared(d);
    reserve(&mut s, &c, d2, p, AGENT, CUSTOMER);
    done(s, c);
}

#[test, expected_failure(abort_code = 9, location = alloca::protocol)]
fun revoked_permit_cannot_reserve() {
    let (mut s, c, d, p) = bootstrap(1, 1, PRICE, 1);
    revoke(&mut s, p, CUSTOMER);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    done(s, c);
}

#[test, expected_failure(abort_code = 10, location = alloca::protocol)]
fun expired_permit_cannot_reserve_at_boundary() {
    let (mut s, mut c, d, p) = bootstrap(1, 1, PRICE, 1);
    clock::increment_for_testing(&mut c, PERMIT_EXPIRY);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    done(s, c);
}

#[test, expected_failure(abort_code = 11, location = alloca::protocol)]
fun expiry_does_not_restore_last_permit_use() {
    let (mut s, mut c, d, p) = bootstrap(1, 1, PRICE, 1);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    clock::increment_for_testing(&mut c, HOLD);
    expire(&mut s, &c, d, 1);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    done(s, c);
}

#[test, expected_failure(abort_code = 12, location = alloca::protocol)]
fun price_ceiling_is_enforced() {
    let (mut s, c, d, p) = bootstrap(1, 1, PRICE - 1, 1);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    done(s, c);
}

#[test, expected_failure(abort_code = 13, location = alloca::protocol)]
fun two_permits_and_agents_cannot_hold_twice_for_one_customer() {
    let (mut s, c, d, p) = bootstrap(2, 1, PRICE, 1);
    let p2 = permit(&mut s, &c, d, CUSTOMER, AGENT_2, PRICE, 1);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    reserve(&mut s, &c, d, p2, AGENT_2, CUSTOMER);
    done(s, c);
}

#[test, expected_failure(abort_code = 14, location = alloca::protocol)]
fun successful_purchase_cap_is_shared_across_permits() {
    let (mut s, c, d, p) = bootstrap(2, 1, PRICE, 1);
    let p2 = permit(&mut s, &c, d, CUSTOMER, AGENT_2, PRICE, 2);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    buy(&mut s, &c, d, CUSTOMER, 1, PRICE);
    reserve(&mut s, &c, d, p2, AGENT_2, CUSTOMER);
    done(s, c);
}

#[test, expected_failure(abort_code = 15, location = alloca::protocol)]
fun stale_cleanup_cannot_release_a_replacement_hold() {
    let (mut s, mut c, d, p) = bootstrap(1, 1, PRICE, 2);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    clock::increment_for_testing(&mut c, HOLD);
    expire(&mut s, &c, d, 1);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    clock::increment_for_testing(&mut c, HOLD);
    expire(&mut s, &c, d, 1);
    done(s, c);
}

#[test, expected_failure(abort_code = 15, location = alloca::protocol)]
fun duplicate_cleanup_fails_without_a_replacement_hold() {
    let (mut s, mut c, d, p) = bootstrap(1, 1, PRICE, 1);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    clock::increment_for_testing(&mut c, HOLD);
    expire(&mut s, &c, d, 1);
    counts(&mut s, d, 1, 0, 0, 0, 1);
    expire(&mut s, &c, d, 1);
    done(s, c);
}

#[test, expected_failure(abort_code = 15, location = alloca::protocol)]
fun purchase_cannot_replay_the_same_hold() {
    let (mut s, c, d, p) = bootstrap(2, 2, PRICE, 1);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    buy(&mut s, &c, d, CUSTOMER, 1, PRICE);
    buy(&mut s, &c, d, CUSTOMER, 1, PRICE);
    done(s, c);
}

#[test, expected_failure(abort_code = 16, location = alloca::protocol)]
fun checkout_fails_at_expiry() {
    let (mut s, mut c, d, p) = bootstrap(1, 1, PRICE, 1);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    clock::increment_for_testing(&mut c, HOLD);
    buy(&mut s, &c, d, CUSTOMER, 1, PRICE);
    done(s, c);
}

#[test, expected_failure(abort_code = 17, location = alloca::protocol)]
fun cleanup_before_expiry_fails() {
    let (mut s, c, d, p) = bootstrap(1, 1, PRICE, 1);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    expire(&mut s, &c, d, 1);
    done(s, c);
}

#[test, expected_failure(abort_code = 18, location = alloca::protocol)]
fun agent_cannot_revoke_or_edit_its_permit() {
    let (mut s, c, _, p) = bootstrap(1, 1, PRICE, 1);
    revoke(&mut s, p, AGENT);
    done(s, c);
}

#[test, expected_failure(abort_code = 18, location = alloca::protocol)]
fun agent_cannot_buy_the_customers_hold() {
    let (mut s, c, d, p) = bootstrap(1, 1, PRICE, 1);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    buy(&mut s, &c, d, AGENT, 1, PRICE);
    done(s, c);
}

#[test, expected_failure(abort_code = 18, location = alloca::protocol)]
fun agent_cannot_cancel_the_customers_hold() {
    let (mut s, c, d, p) = bootstrap(1, 1, PRICE, 1);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    s.next_tx(AGENT);
    let mut drop = s.take_shared_by_id<Drop>(d);
    protocol::release_own(&mut drop, 1, &c, s.ctx());
    test_scenario::return_shared(drop);
    done(s, c);
}

#[test, expected_failure(abort_code = 19, location = alloca::protocol)]
fun insufficient_payment_aborts() {
    let (mut s, c, d, p) = bootstrap(1, 1, PRICE, 1);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    buy(&mut s, &c, d, CUSTOMER, 1, PRICE - 1);
    done(s, c);
}

#[test, expected_failure(abort_code = 20, location = alloca::protocol)]
fun overpayment_aborts() {
    let (mut s, c, d, p) = bootstrap(1, 1, PRICE, 1);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    buy(&mut s, &c, d, CUSTOMER, 1, PRICE + 1);
    done(s, c);
}

#[test, expected_failure(abort_code = 22, location = alloca::protocol)]
fun elapsed_hold_must_be_cleaned_before_a_new_reservation() {
    let (mut s, mut c, d, p) = bootstrap(1, 1, PRICE, 2);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    clock::increment_for_testing(&mut c, HOLD);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    done(s, c);
}

#[test, expected_failure(abort_code = 23, location = alloca::protocol)]
fun customer_and_agent_must_be_distinct() {
    let (mut s, c, d, _) = bootstrap(1, 1, PRICE, 1);
    permit(&mut s, &c, d, CUSTOMER, CUSTOMER, PRICE, 1);
    done(s, c);
}

#[test, expected_failure(abort_code = 24, location = alloca::protocol)]
fun merchant_cannot_reduce_supply_below_allocations() {
    let (mut s, c, d, p) = bootstrap(2, 2, PRICE, 2);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    buy(&mut s, &c, d, CUSTOMER, 1, PRICE);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    s.next_tx(MERCHANT);
    let mut drop = s.take_shared_by_id<Drop>(d);
    terms(&mut drop, PRICE, 1, 2, s.ctx());
    test_scenario::return_shared(drop);
    done(s, c);
}

#[test, expected_failure(abort_code = 25, location = alloca::protocol)]
fun merchant_cannot_lower_cap_with_unreleased_holds() {
    let (mut s, c, d, p) = bootstrap(2, 2, PRICE, 1);
    reserve(&mut s, &c, d, p, AGENT, CUSTOMER);
    s.next_tx(MERCHANT);
    let mut drop = s.take_shared_by_id<Drop>(d);
    terms(&mut drop, PRICE, 2, 1, s.ctx());
    test_scenario::return_shared(drop);
    done(s, c);
}
