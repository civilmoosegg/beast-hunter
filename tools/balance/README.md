# Balance tools

These belong to prototype 1 and its parked action rules. They are kept because the method will be useful again.

```sh
node habits.js          # win rates against each hidden habit in prototype 1

gcc -O3 solve-current.c -o solve-current -lm
./solve-current current 40 15 10 3 4 0 5 2 5 5 5 5 5 1

gcc -O3 solve-costs.c -o solve-costs -lm
./solve-costs costs 40 15 10 0 0 0 0 0 0 5 5 5 5 0 2 5 2 3 2 3
```

The solvers work in units of 100 bravery or HP and can take a minute or more. Arguments, in order: label, HP, bravery cap, starting bravery, attack loss to defend, attack gain over strike, parry gain on heavy (0 = half), strike gain on heavy, opening loss to defend, opening loss to strike, break HP damage, break bonus, bravery after a break, bravery after a heavy, minimum bravery for a heavy.

`solve-costs` ignores the six exchange amounts and adds the costs of attack, heavy, opening, parry, defend and strike.

They show what two perfect players would do. That tells us whether an option is dead, not whether the game is fun.
