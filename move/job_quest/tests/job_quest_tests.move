#[test_only]
module job_quest::job_quest_tests;

use job_quest::job_quest::{Self, BadgeMinted, CookBadge, Leaderboard};
use std::string;
use sui::clock;
use sui::event;
use sui::test_scenario;

const WHEN: u64 = 1_000;

fun mint_as(
    scenario: &mut test_scenario::Scenario,
    player: address,
    hunt: u64,
    chop: u64,
    dish: u64,
) {
    test_scenario::next_tx(scenario, player);
    let mut clock = clock::create_for_testing(test_scenario::ctx(scenario));
    clock.set_for_testing(WHEN);
    let mut board = test_scenario::take_shared<Leaderboard>(scenario);
    job_quest::mint_badge(&mut board, hunt, chop, dish, &clock, test_scenario::ctx(scenario));
    clock.destroy_for_testing();
    test_scenario::return_shared(board);
}

#[test]
fun valid_mint_keeps_the_sum() {
    let player = @0xA;
    let mut scenario = test_scenario::begin(player);
    job_quest::init_for_test(test_scenario::ctx(&mut scenario));
    mint_as(&mut scenario, player, 800, 1850, 570);
    // next_tx clears the event buffer, so the mint event is read in the open transaction.
    let minted = event::events_by_type<BadgeMinted>();
    assert!(minted.length() == 1);
    assert!(job_quest::minted_player(&minted[0]) == player);
    assert!(job_quest::minted_total(&minted[0]) == 3220);
    assert!(job_quest::minted_time(&minted[0]) == WHEN);
    test_scenario::next_tx(&mut scenario, player);
    let badge = test_scenario::take_from_sender<CookBadge>(&scenario);
    assert!(job_quest::badge_owner(&badge) == player);
    assert!(job_quest::score_hunt(&badge) == 800);
    assert!(job_quest::score_chop(&badge) == 1850);
    assert!(job_quest::score_dish(&badge) == 570);
    assert!(job_quest::total_score(&badge) == 3220);
    assert!(job_quest::minted_at_ms(&badge) == WHEN);
    assert!(job_quest::badge_name(&badge) == string::utf8(b"Head Cook"));
    let board = test_scenario::take_shared<Leaderboard>(&scenario);
    assert!(job_quest::board_len(&board) == 1);
    assert!(job_quest::board_player(&board, 0) == player);
    assert!(job_quest::board_total(&board, 0) == 3220);
    test_scenario::return_shared(board);
    test_scenario::return_to_sender(&scenario, badge);
    test_scenario::end(scenario);
}

#[test]
fun leaderboard_keeps_ten_sorted_and_drops_a_lower_score() {
    let mut scenario = test_scenario::begin(@0x1);
    job_quest::init_for_test(test_scenario::ctx(&mut scenario));
    let players = vector[@0x1, @0x2, @0x3, @0x4, @0x5, @0x6, @0x7, @0x8, @0x9, @0xA];
    let hunts = vector[510, 520, 530, 540, 550, 560, 570, 580, 590, 600];
    let mut i = 0;
    while (i < 10) {
        mint_as(&mut scenario, players[i], hunts[i], 480, 300);
        i = i + 1;
    };
    test_scenario::next_tx(&mut scenario, @0x1);
    {
        let board = test_scenario::take_shared<Leaderboard>(&scenario);
        assert!(job_quest::board_len(&board) == 10);
        let mut rank = 0;
        while (rank < 10) {
            let expected = (600 - rank * 10) + 780;
            assert!(job_quest::board_total(&board, rank) == expected);
            if (rank > 0) {
                assert!(job_quest::board_total(&board, rank) < job_quest::board_total(&board, rank - 1));
            };
            rank = rank + 1;
        };
        test_scenario::return_shared(board);
    };
    mint_as(&mut scenario, @0xB, 500, 480, 300);
    test_scenario::next_tx(&mut scenario, @0xB);
    let low = test_scenario::take_from_sender<CookBadge>(&scenario);
    assert!(job_quest::total_score(&low) == 1280);
    {
        let board = test_scenario::take_shared<Leaderboard>(&scenario);
        assert!(job_quest::board_len(&board) == 10);
        assert!(job_quest::board_total(&board, 0) == 1380);
        assert!(job_quest::board_total(&board, 9) == 1290);
        test_scenario::return_shared(board);
    };
    test_scenario::return_to_sender(&scenario, low);
    mint_as(&mut scenario, @0xC, 700, 480, 300);
    test_scenario::next_tx(&mut scenario, @0x1);
    let board = test_scenario::take_shared<Leaderboard>(&scenario);
    assert!(job_quest::board_len(&board) == 10);
    assert!(job_quest::board_player(&board, 0) == @0xC);
    assert!(job_quest::board_total(&board, 0) == 1480);
    assert!(job_quest::board_total(&board, 9) == 1300);
    let mut rank = 1;
    while (rank < 10) {
        assert!(job_quest::board_total(&board, rank) < job_quest::board_total(&board, rank - 1));
        rank = rank + 1;
    };
    test_scenario::return_shared(board);
    test_scenario::end(scenario);
}
