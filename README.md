# Lofi Gets the Job

Play it at https://lofi-gets-the-job.vercel.app/ or https://sammycodes1.github.io/lofi-gets-the-job/

Lofi the Yeti wants the head cook job at the Frosty Ladle. Chef Mochi sets three trials: gather five ingredients in the snow, chop on a beat, and cook a signature dish from memory. Pass them and the hat fits. The game can then mint a Cook Badge on Sui testnet and file the total on a shared leaderboard.

## How to play

Tap, click, or use the keys below. Every scene has buttons, so a phone can finish the game with touch alone.

- Menus: tap the buttons. The speaker in the corner mutes the music and remembers that choice.
- Intro and the cards between trials: tap, Space, or Enter.
- Ingredient Hunt: WASD or the arrow keys. On a touch screen, drag on the left half of the picture. Collect five ingredients before the clock ends. Snowballs steal seconds.
- Chopping Rhythm: Space, or tap the picture, when the ring meets the board. Eight hits will pass. Escape pauses, and the slider there lines the beat up with your speakers.
- Signature Dish: watch the order, then tap the same foods. Keys 1 through 6 match the shelf. H shows the order again and costs points. Three hats are the lives.
- After the ceremony, mint the badge or skip. Share writes a post with the title, the score, and the hackathon name.

A failed trial keeps the scores you already earned. The best total on this browser is saved with them.

## Run it locally

From this folder:

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

Open http://127.0.0.1:8765/. The page needs a static server because it loads ES modules.

## Sui

The page talks to Sui testnet. `@mysten/sui` 3.2.0 and `@mysten/wallet-standard` 0.23.0 load from a CDN, so there is no build step. Slush and any other Wallet Standard wallet can connect. The mint builds `job_quest::mint_badge` with the three saved scores and the shared clock, then the wallet signs and submits it. The leaderboard is a shared object. Reading the top ten uses a public fullnode and does not ask for a wallet. Playing the trials does not ask for one either. Minting does, and it also needs a little testnet SUI for gas. A public faucet is at https://faucet.sui.io/.

The contract accepts hunt scores from 500 to 800, chop scores from 480 to 1850, and dish scores from 300 to 570. The stored total is the sum. The badge is named Head Cook.

- Package: `0xa0fa4e3dc4a5615b5ef0d9b61b7320c6fe9da7da390ce0706151a2fa8f686e68`
- Leaderboard: `0x7b7d8717708db6da6eeb9199e5bac937c475198f5bf8d679d6d736a935ec6d67`
- Publish: https://suiscan.xyz/testnet/tx/Hqwm4wNgpaSVq8vVvTf9nycgTU6yTXwguzUKuudA3gJS

Scores are reported by the client and are not cryptographically verified. That is acceptable for a hackathon demo. A signed attestation of the trial would be the next step.

## Credits

This is a community entry for CLAY Hackathon III. It is not affiliated with Lofi the Yeti.
