# Product and design decisions

A tongue-in-cheek Battleships for the engineers at Alecto, a legal tech firm, to play on their breaks. Built for 2 to 6 players, scoped to one hour.

## Who it is for

- **Alecto's engineers, between tasks.** Simple enough for a child to pick up, but choosing whom to attack keeps adults interested.
- **Remote first.** Nobody can see anyone else's screen, so the board follows the action, the last shot is described in words, and the browser tab says when it is your turn.
- **Phones are first class.** One large board at a time with rivals in a strip above it. Firing is aim, then confirm, so a fat thumb does not waste a turn.

## Joining

- **One invite link, up to six seats.** The host does not need to know who is coming. Each player gets a private link on joining, and reopening it returns them to their seat.
- **The line-up is sealed when the host presses Start.** Fleets are placed while others are still arriving, and the host can remove someone who never finishes placing.
- **Friends only.** Matching strangers online needs a queue, moderation and handling for people who quit, which would have cost the ending its polish.

## Playing

- **Every shot is public and damage is shared.** You can finish off a ship someone else found, which creates grudges.
- **One shot per turn, no turn clock.** Anyone can skip a player who has been idle for 30 seconds, so one distraction cannot freeze the game.
- **Two modes.** Quick (8×8, three ships) is the default because six players on the full board takes too long for a break. Classic (10×10, five ships) keeps the original size.

## Making the ending fun

- **Sudden Death.** When two players remain and either is down to one ship, both get three shots a turn. The slow hunt for the last ship becomes the fastest part.
- **Knocked out, still playing.** You secretly back a survivor and score when they sink a ship. If they go down, you pick again. Survivors are never affected.
- **Everyone is ranked.** The last captain floating is first. The rest are ranked on points (hit 1, sinking 3, backed sinking 2), so the first player out can still finish second.
- **Everyone gets an award**, and last place shoots first in the rematch.

## Leaderboard

- **An email is optional, and only for the leaderboard.** Leave it empty and you play off the record. It links your games across devices and nicknames without accounts or passwords.
- **One shared board.** Wins first, then points, because this is for one team.
- **Emails are never shown** and are stored only as a keyed hash. Your name and record change only when a game finishes, not when someone types your address.
- **SQLite for now.** It needs no setup, but it lives on one server's disk. A leaderboard people care about would likely need a more persistent store, such as Postgres, with backups.

## Look and feel

- **It looks like Alecto's website.** The sea is the grid from its "How it works" section, with the same crosses and travelling purple pulse. The pulse stops while you aim.
- **The ships are conveyancing pain points:** HMS Broken Chain, HMS Slow Search, HMS Lost Paperwork, HMS Endless Enquiry and HMS Gazumper. Awards follow suit, from "Completed on time" to "Lost in the post", and Sudden Death opens with "Time is of the essence".
- **It knows you should be working.** Outside lunch, the start screen asks whether it is time for a break yet, and the button reads "Create game anyway".
- **The joke is the process, never the client.** The jokes stick to searches, chains and paperwork.
- **Told apart by pattern, not just colour.** Each player has a flag, and hits, misses and sunk ships differ in shape.

## Left out on purpose

- **A closing storm that reveals ships.** Sudden Death solves the same problem with one rule.
- **Emoji reactions.** Sound and animation came first.

## Known limitations

- If the host leaves before pressing Start, the others need a new game.
- A private link is the only key to a seat. Anyone you send it to can play as you, so share the invite link instead.
- Emails are not checked, so someone could play under a colleague's address. Work sign-in would fix that.
- The key for hashing emails sits in the same database, so a leaked copy could be used to test guessed addresses. It should move to a secret store along with Postgres.
- Screens refresh once a second rather than instantly.
