# AELP-61: Course ki details badalna

**Story:** As an instructor, I want to edit course details so that my course information stays correct.
**Assignee:** Abdul Baqi

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

Draft badalna pehle se tha (AELP-55). Is story mein **published** course badalna aaya hai:

1. Instructor "Courses" se published course kholta hai.
2. Title, description, category, level ya outcomes badal kar "Send changes for review" dabata hai.
3. Page batata hai ke tabdeeli review ka intezar kar rahi hai. Tab tak students purani maloomat dekhte hain.
4. "Take back changes" se tabdeeli wapas ho jati hai.
5. "Price and publish" mein price badal kar "Save price" dabata hai. Nayi price foran lagti hai.

## Kya kab badal sakta hai

| Course | Maloomat | Price | Cover, lessons, files |
| --- | --- | --- | --- |
| Draft | Foran | Foran | Foran |
| In review | Nahi, pehle withdraw karein | Nahi | Nahi |
| Published | Admin ke check ke baad | Foran | Nahi |

Published course ki description kam az kam 50 characters ki, aur kam az kam ek outcome hona chahiye.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Intezar karne wali tabdeeli ka record (`pendingEdit`) | `server/src/models/Course.js` |
| Badalna, wapas lena, price | `server/src/controllers/courseController.js` |
| Description aur outcomes ki shart | `server/src/services/courseReadiness.js` |
| Course ka page | `web/src/pages/CourseEditor.jsx` |
| "Your changes wait for review" ka card | `web/src/components/PendingEditNotice.jsx` |
| Price ka page | `web/src/pages/CoursePrice.jsx` |
| Tests | `server/test/course.test.js`, "a published course" |

## API

| Request | Kaam |
| --- | --- |
| `PUT /api/instructor/courses/:id` | Draft foran badalta hai. Published course mein `pendingEdit` banta hai |
| `DELETE /api/instructor/courses/:id/pending-edit` | Tabdeeli wapas lena |
| `PUT /api/instructor/courses/:id/price` | Ab published course ke liye bhi |

## Yeh aise kyun banaya

- **Students ko sirf wohi nazar aaye jo admin ne dekha ho.** Warna instructor achha course approve karwa kar baad mein kuch bhi likh sakta tha.
- **Purani aur nayi maloomat alag alag save hoti hain.** Is liye review ke dauran course band nahi hota aur students ka kaam nahi rukta.
- **Har tabdeeli ki apni id hai.** Admin jo version parhega wohi approve hoga, chahe instructor us waqt dobara kuch badal de.
- **Price foran badalti hai,** kyunke us mein check karne wali koi cheez nahi.
- **Cover, lessons aur files band hain,** siwaye lesson ke "Free preview" switch ke (AELP-20). Yeh sab se chhota mehfooz tareeqa hai. In ki tabdeeli ke liye har file ke do version rakhne parte.
- **Wohi purani maloomat dobara bheji jaye to kuch intezar mein nahi jata,** taake admin ke paas khali kaam na aaye.

## Abhi kya nahi hai

- Course publish karne aur tabdeeli approve karne wala page AELP-62 mein aayega. **Tab tak website par koi course published nahi hota, is liye yeh hissa abhi sirf tests mein nazar aata hai.**
- Tabdeeli approve ya wapas hone par email nahi jati.

## Chala kar dekhein

```powershell
cd D:\project_AELP\server
```

```powershell
npm.cmd test
```

Server aur website chal rahe hon to instructor account se koi draft khol kar badlein aur "Save draft" dabayein. Draft pehle ki tarah chalna chahiye.

## Commit aur push (Abdul Baqi)

**1. Naam badlein.** Pichli story Ibrahim ki thi:

```powershell
cd D:\project_AELP
```

```powershell
git config user.name "Abdul Baqi"
```

```powershell
git config user.email "ABDUL_BAQI_KI_GITHUB_EMAIL"
```

**2. Dekhein kya commit hoga.** List mein `.env`, `uploads` ya `node_modules` nahi hona chahiye:

```powershell
git add .
```

```powershell
git status
```

**3. Commit aur push karein:**

```powershell
git commit -m "AELP-61 Edit course details"
```

```powershell
git push https://AbdulBaqi2281@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Abdul Baqi ka naam hai.
