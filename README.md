# Math Trainer

Bite-size, interactive math lessons for money and investing, built phone-first. Each lesson is a few short screens: an idea, something to play with, then quick questions with hints that explain the specific mistake. Lessons you finish come back as spaced review, after 1, 3, 7, 16 and 35 days, with fresh numbers each time.

**Unit 1, Percentages:** percent ↔ decimal ↔ fraction · a percent of a number · percent change · ups and downs don't cancel · percentage points and fees
**Unit 2, Compound growth:** growth factors · interest on interest · the compound growth formula · the Rule of 72 · inflation and real returns
**Unit 3, Algebra: undoing a function:** formulas are functions · undoing a function · break-even · rearranging formulas · when two plans cost the same
**Unit 4, Logarithms:** logs count multiplications · halving and binary search · logs undo exponents · how long until…? · log scales
**Unit 5, Sums and series:** Σ is a for loop · adding a steady pattern · geometric series · saving every year · loan payments
**Unit 6, Functions and graphs:** reading a graph · slope is a rate · lines: y = mx + b · linear vs exponential · reading financial charts
**Unit 7, Probability and expected value:** probability is a fraction · and, or, at least one · expected value · insurance and warranties · simulate it
**Unit 8, Statistics for risk:** mean and median · volatility: standard deviation · the bell curve · correlation · diversification
**Unit 9, Time value of money:** a dollar today vs. tomorrow · valuing a stream of payments · net present value · internal rate of return · putting it all together
**Unit 10, Taxes and registered accounts:** marginal vs. average rate · deductions vs. credits · RRSP vs. TFSA · taxes on investment income · tax drag
**Unit 11, Bonds and yields:** how a bond works · pricing a bond · rates up, prices down · yields · credit risk and the yield curve
**Unit 12, Options basics:** calls and puts · payoff at expiry · leverage: big wins, total losses · options as insurance · what an option is worth
**Unit 13, Index funds and fees:** what a fund is · the MER · fees compound too · beating the benchmark · averaging and rebalancing
**Unit 14, Mortgages:** how a mortgage works · the monthly payment · where the payment goes · renewals and rate changes · paying it off faster
**Unit 15, Retirement planning:** how much do you need? · the 4% rule · will the money last? · getting there · CPP, OAS and timing
**Unit 16, Reading financial statements:** the income statement · the balance sheet · cash isn't profit · EPS and P/E · comparing companies
**Unit 17, Exponents and e:** exponent rules · roots: averaging growth · compounding more often · where e comes from · ln undoes e
**Unit 18, Valuing a stock:** what a share is worth · growing dividends · what return to demand · discounted cash flow · multiples and a margin of safety
**Unit 19, Bayes and updating beliefs:** conditional probability · false positives · Bayes' rule · updating with odds · skill or luck?
**Unit 20, Monte Carlo simulation:** estimate by simulating · random numbers in code · how many runs? · simulating an investment · will the money last?
**Unit 21, Big-O and growth rates:** counting steps · keep the biggest term · halving: log n · the growth ladder · predicting run time
**Unit 22, Risk, return and the Sharpe ratio:** return and excess return · the Sharpe ratio · mixing with cash and leverage · drawdowns and recovery · using the Sharpe ratio well
**Unit 23, Budgeting and debt payoff:** where the money goes · emergency and sinking funds · how long to pay off a debt · avalanche vs. snowball · pay down or invest?
**Unit 24, Credit cards:** how card interest works · the minimum payment trap · cash advances and fees · rewards vs. interest · balance transfers and utilization
**Unit 25, Rent vs. buy:** the costs you never get back · cash up front · the down payment's hidden cost · leverage and equity · comparing over time
**Unit 26, Insurance:** how insurers price risk · deductibles · life insurance: how much? · disability insurance · what to insure, what to skip
**Unit 27, Currency and exchange rates:** reading an exchange rate · spreads and conversion fees · currency and your returns · why exchange rates move · hedging and converting cheaply
**Unit 28, RESP, FHSA and RDSP:** RESP: the 20% grant · RESP: catching up and taking money out · FHSA: deduct now, tax-free later · RDSP: grants up to 300% · which plan first?
**Unit 29, Behavioural finance:** loss aversion and framing · anchoring and mental accounting · overconfidence and trading · chasing returns and panic selling · present bias and automation
**Unit 30, Retirement withdrawals:** three ways to withdraw · RRSP to RRIF · which account first? · sequence risk up close · annuities: buying a pension
**Unit 31, Linear algebra lite:** vectors are arrays · the dot product · matrices: many dot products at once · solving two equations · diversification in matrix form
**Unit 32, Corporate finance:** the cost of capital · project cash flows · choosing projects · debt and leverage · paying shareholders
**Unit 33, Estate planning and wills:** why a will matters · taxes at death · probate and beneficiaries · homes, cottages and the tax bill · fair shares and gifts
**Unit 34, Mixed review:** core maths · probability and risk · investing · money and taxes · everything, weighted to your misses

Lessons and questions come with diagrams (cash-flow timelines, percent grids, probability trees, waterfalls, statements and more), and the practice problems draw fresh ones with their numbers.

The **</>** button shows the JavaScript version of each idea.

## Use it

- Open the GitHub Pages URL on your phone, then **Share → Add to Home Screen** (iPhone) or **⋮ → Add to Home screen** (Android). It opens full screen and works offline.
- To sync progress between devices, follow [`sync/SETUP.md`](sync/SETUP.md).

## Run it locally

```sh
python3 -m http.server
# open http://localhost:8000
node test/content-check.js   # sanity-checks every lesson and problem generator
```

No build step, no dependencies.
