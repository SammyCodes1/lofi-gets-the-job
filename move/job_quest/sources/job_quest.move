module job_quest::job_quest;

use std::string::{Self, String};
use sui::clock::Clock;
use sui::event;

// Exact trial caps: five ingredients with a full minute, twelve perfect chops, three clear rounds.
const MIN_HUNT: u64 = 500;
const MAX_HUNT: u64 = 800;
const MIN_CHOP: u64 = 480;
const MAX_CHOP: u64 = 1850;
const MIN_DISH: u64 = 300;
const MAX_DISH: u64 = 570;
const BOARD_CAP: u64 = 10;

#[error(code = 0)]
const EHuntLow: vector<u8> = b"Hunt score is below 500";
#[error(code = 1)]
const EChopLow: vector<u8> = b"Chop score is below 480";
#[error(code = 2)]
const EDishLow: vector<u8> = b"Dish score is below 300";
#[error(code = 3)]
const EHuntHigh: vector<u8> = b"Hunt score is above 800";
#[error(code = 4)]
const EChopHigh: vector<u8> = b"Chop score is above 1850";
#[error(code = 5)]
const EDishHigh: vector<u8> = b"Dish score is above 570";

public struct CookBadge has key, store {
    id: UID,
    owner: address,
    score_hunt: u64,
    score_chop: u64,
    score_dish: u64,
    total_score: u64,
    minted_at_ms: u64,
    name: String,
}

public struct Entry has copy, drop, store {
    player: address,
    total: u64,
}

public struct Leaderboard has key {
    id: UID,
    entries: vector<Entry>,
}

public struct BadgeMinted has copy, drop {
    player: address,
    total: u64,
    timestamp: u64,
}

fun init(ctx: &mut TxContext) {
    transfer::share_object(Leaderboard {
        id: object::new(ctx),
        entries: vector[],
    });
}

// Public is the PTB-callable form on this CLI. `entry` on a public function only warns.
// The badge is the sender's NFT, so the mint transfers it to them.
#[allow(lint(self_transfer))]
public fun mint_badge(
    board: &mut Leaderboard,
    hunt: u64,
    chop: u64,
    dish: u64,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    assert!(hunt >= MIN_HUNT, EHuntLow);
    assert!(chop >= MIN_CHOP, EChopLow);
    assert!(dish >= MIN_DISH, EDishLow);
    assert!(hunt <= MAX_HUNT, EHuntHigh);
    assert!(chop <= MAX_CHOP, EChopHigh);
    assert!(dish <= MAX_DISH, EDishHigh);
    // The stored total is the sum, so a caller cannot file a different one.
    let total = hunt + chop + dish;
    let player = ctx.sender();
    let minted_at_ms = clock.timestamp_ms();
    place(board, player, total);
    transfer::public_transfer(CookBadge {
        id: object::new(ctx),
        owner: player,
        score_hunt: hunt,
        score_chop: chop,
        score_dish: dish,
        total_score: total,
        minted_at_ms,
        name: string::utf8(b"Head Cook"),
    }, player);
    event::emit(BadgeMinted {
        player,
        total,
        timestamp: minted_at_ms,
    });
}

// Ties stay behind the earlier row. A full board moves only for a strictly higher total.
fun place(board: &mut Leaderboard, player: address, total: u64) {
    let n = vector::length(&board.entries);
    let mut place = 0;
    while (place < n) {
        let current = vector::borrow(&board.entries, place);
        if (current.total < total) {
            break
        };
        place = place + 1;
    };
    if (place == n && n == BOARD_CAP) {
        return
    };
    vector::insert(&mut board.entries, Entry { player, total }, place);
    if (vector::length(&board.entries) > BOARD_CAP) {
        vector::remove(&mut board.entries, BOARD_CAP);
    };
}

public(package) fun score_hunt(badge: &CookBadge): u64 { badge.score_hunt }

public(package) fun score_chop(badge: &CookBadge): u64 { badge.score_chop }

public(package) fun score_dish(badge: &CookBadge): u64 { badge.score_dish }

public(package) fun total_score(badge: &CookBadge): u64 { badge.total_score }

public(package) fun minted_at_ms(badge: &CookBadge): u64 { badge.minted_at_ms }

public(package) fun badge_owner(badge: &CookBadge): address { badge.owner }

public(package) fun badge_name(badge: &CookBadge): String { badge.name }

public(package) fun board_len(board: &Leaderboard): u64 {
    vector::length(&board.entries)
}

public(package) fun board_player(board: &Leaderboard, index: u64): address {
    vector::borrow(&board.entries, index).player
}

public(package) fun board_total(board: &Leaderboard, index: u64): u64 {
    vector::borrow(&board.entries, index).total
}

public(package) fun minted_player(minted: &BadgeMinted): address { minted.player }

public(package) fun minted_total(minted: &BadgeMinted): u64 { minted.total }

public(package) fun minted_time(minted: &BadgeMinted): u64 { minted.timestamp }

#[test_only]
public fun init_for_test(ctx: &mut TxContext) {
    init(ctx);
}

// Error constants are internal, so only this module can name them in expected_failure.
#[test_only]
use sui::clock::create_for_testing;
#[test_only]
use sui::test_scenario;

#[test_only]
fun try_mint(hunt: u64, chop: u64, dish: u64) {
    let player = @0xA;
    let mut scenario = test_scenario::begin(player);
    init(test_scenario::ctx(&mut scenario));
    test_scenario::next_tx(&mut scenario, player);
    let mut clock = create_for_testing(test_scenario::ctx(&mut scenario));
    clock.set_for_testing(1_000);
    let mut board = test_scenario::take_shared<Leaderboard>(&scenario);
    mint_badge(&mut board, hunt, chop, dish, &clock, test_scenario::ctx(&mut scenario));
    clock.destroy_for_testing();
    test_scenario::return_shared(board);
    test_scenario::end(scenario);
}

#[test, expected_failure(abort_code = EHuntLow)]
fun hunt_below_min_aborts() {
    try_mint(499, 480, 300);
}

#[test, expected_failure(abort_code = EChopLow)]
fun chop_below_min_aborts() {
    try_mint(500, 479, 300);
}

#[test, expected_failure(abort_code = EDishLow)]
fun dish_below_min_aborts() {
    try_mint(500, 480, 299);
}

#[test, expected_failure(abort_code = EHuntHigh)]
fun hunt_above_max_aborts() {
    try_mint(801, 480, 300);
}

#[test, expected_failure(abort_code = EChopHigh)]
fun chop_above_max_aborts() {
    try_mint(500, 1851, 300);
}

#[test, expected_failure(abort_code = EDishHigh)]
fun dish_above_max_aborts() {
    try_mint(500, 480, 571);
}
