# AELP-60: Course price

**Story:** As an instructor, I want to set the course price so that I can earn from it or offer it for free.
**Assignee:** Abdul Baqi

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. Instructor apna draft kholta hai aur upar "Price and publish" (step 4) dabata hai.
2. "Paid course" ya "Free course" chunta hai. Paid mein price likhta hai.
3. Page foran dikhata hai ke platform ki fee kitni hai aur instructor ko kitna milega.
4. Chahe to "Publish on" mein tareekh deta hai, phir "Save draft" dabata hai.
5. Jab "Before you publish" ki poori list done ho, "Submit for review" dabata hai.
6. Review ke dauran course badla nahi ja sakta. "Withdraw to draft" se wapas draft ban jata hai.

## Abhi submit kyun nahi hota

Submit ke liye kam az kam ek lesson chahiye, aur lessons AELP-57 mein banenge. Is liye button abhi band rehta hai aur page wajah batata hai. Code tayyar hai: tests mein lesson farz kar ke submit chala kar dekha gaya hai.

## Rules

| Cheez | Rule |
| --- | --- |
| Price | Poore rupees, 100 se 100,000. Free ka matlab 0 |
| Platform fee | 10%, sirf misaal. Asal fee abhi kisi ne tay nahi ki, aur koi asli payment nahi hoti |
| Publish on | Zaroori nahi. Guzri hui tareekh mana hai |

## Code kahan hai

| Kaam | File |
| --- | --- |
| Price ki hadein aur fee | `server/src/config/courses.js` |
| Price aur tareekh ka check | `server/src/validators/coursePrice.js` |
| Pakistan ka aaj ka din | `server/src/utils/day.js` |
| "Before you publish" ki list | `server/src/services/courseReadiness.js` |
| Lessons ki ginti (abhi 0) | `server/src/services/lessons.js` |
| Price, submit aur withdraw | `server/src/controllers/courseController.js` |
| Step 4 ka page | `web/src/pages/CoursePrice.jsx` |
| "In review" ka card | `web/src/components/ReviewNotice.jsx` |
| Upar ke steps | `web/src/components/StepBar.jsx` |
| Tests | `server/test/course.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `PUT /api/instructor/courses/:id/price` | Price aur tareekh save karna |
| `POST /api/instructor/courses/:id/submit` | Review ke liye bhejna |
| `POST /api/instructor/courses/:id/withdraw` | Review se wapas draft banana |

Course ke jawab mein `missing` ki jagah ab `checklist` hai: har cheez ka naam, aur woh ho gayi ya nahi.

## Yeh aise kyun banaya

- **Submit ka faisla server karta hai.** Button band hona sirf sahulat hai. Koi seedha request bheje to bhi server poori list khud check karta hai.
- **Price ki teen halatein hain:** `null` yani abhi nahi chuni, `0` yani free, warna rupees. Is liye list mein "Not set", "Free" ya "Rs 3,500" aata hai.
- **Fee sirf server mein likhi hai** aur page usay wahan se leta hai. Badalni ho to ek hi jagah badlegi.
- **Tareekh text ki shakal mein save hoti hai,** jaise `2026-12-31`, aur is ka matlab Pakistan ka woh din hai. Time zone se din aage peeche nahi hota.
- **Review mein course band hota hai,** warna instructor check hone ke baad kuch aur daal sakta tha. Draft ke ilawa server har tabdeeli mana karta hai.
- **"Published" koi nahi laga sakta.** Woh admin ke review ka kaam hai.

## Abhi kya nahi hai

- Admin ka review page is sprint mein nahi hai, is liye course "In review" par ruk jata hai.
- "Publish on" ki tareekh sirf save hoti hai. Us din khud publish karne wala code nahi hai.
- Asli payment nahi hai.

## Figma se farq (screen 040)

- List mein "Price" bhi hai.
- Fee ke neeche likha hai ke yeh sirf misaal hai.
- "Withdraw to draft" ka card izafi hai.
- "Step 4 of 4" ke sath course ka naam bhi hai.

## Chala kar dekhein

```powershell
cd D:\project_AELP\server
npm.cmd test
```

Server aur website chal rahe hon to instructor account se login karein, "Courses" se koi draft kholein, phir "Price and publish" dabayein.

## Commit aur push (Abdul Baqi)

**1. Naam check karein.** `Abdul Baqi` aana chahiye:

```powershell
cd D:\project_AELP
git config user.name
```

**2. Dekhein kya commit hoga.** List mein `.env`, `uploads` ya `node_modules` nahi hona chahiye:

```powershell
git add .
git status
```

**3. Commit aur push karein:**

```powershell
git commit -m "AELP-60 Add course price and review"
git push https://AbdulBaqi2281@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Abdul Baqi ka naam hai.

Agli story AELP-59 bhi Abdul Baqi ki hai, is liye naam na badlein.
