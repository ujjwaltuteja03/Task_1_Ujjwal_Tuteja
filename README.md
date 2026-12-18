# All work: redesign

Live: `https://ujjwaltuteja03.github.io/Wyrd_Assignment_Ujjwal_Tuteja/`
Preview the states: `https://ujjwaltuteja03.github.io/Wyrd_Assignment_Ujjwal_Tuteja/?state=empty` and `<https://ujjwaltuteja03.github.io/Wyrd_Assignment_Ujjwal_Tuteja/?state=overloaded`
(or use the Normal / Empty / 5× data switch in the toolbar)

## The 3 questions a person wants most answered at 10 am
1. What is late or due today, and how late? (answered by the counts at the top and "4d late" on each row)
2. What is stuck? (blocked work, and work waiting on the client)
3. Who is responsible for the stuck job? (owner names on every row, plus an owner filter)

## What I removed
- **The table header and the ID, Client, Brand and Type columns.** They were the same on most rows and
  made every row look alike. They now sit in one small line under the title, so nothing is lost.
- **The "normal" priority label.** Normal is the default, so showing it on 24 rows was noise. Urgent,
  high and low get a tag, so a missing tag means normal.
- **Raw dates as the main signal.** "Nov 16" forced the reader to compare against today. The date
  is still there, small, under the relative label.

## What I grouped
- **By urgency, not by arrival order:** Overdue, Blocked, Due today, With client, This week, Later,
  Done. Each item sits in exactly one group, with the most urgent first.
- **Four count tiles at the top** (Overdue, Due today, Blocked, With client). They overlap on
  purpose: 4 of the 8 client-review jobs are also overdue or due today, so a tile is a filter,
  not a slice of a total. Clicking one filters the list.
- **Done work is collapsed** behind "Show 9 done". It never competes with live work, and it is one
  click away.
- In the overloaded state, each group shows 12 rows and a "Show N more" button.

## What I moved
- **Late and blocked work to the top** of the page.
- **The due date to the right, as "4d late" / "Today" / "in 5d"**, in red when overdue.
- **Status as a tag next to the due date.** Blocked (our problem) and Client review (the client's
  move) have their own colours, so an overdue job that is waiting on the client looks different
  from one that is simply behind.
- **Owners from initials to names**, using `people-and-clients.json`; hovering shows the role.

## Data fields I added
None in the JSON files. I derive two things in the browser: the urgency group and the days
late, both computed from `today`. The data has no "blocked by" or "why" field, and I didn't
invent one. A real tracker would benefit from it.

## How I used AI
I used Claude (chat) throughout.
- It analysed the starter code and the data, and I ran a small script to get the real counts.
- It proposed the urgency groups and wrote most of the first drafts of the JS and CSS.
- I ran and tested everything myself on a laptop and a real phone, in both themes, and checked the counts against the data. I decided what to keep, and caught a mistake in its expected bucket counts, which is why the tiles are filters rather than a sum.