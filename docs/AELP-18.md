# AELP-18: Courses filter karna

**Story:** As a student, I want to filter courses by category, price, level and rating so that I can find a suitable course faster.
**Assignee:** Abdul Baqi

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. "Courses" page par category ka chip dabata hai. Category ki subcategories hon to neeche doosri line aati hai.
2. Level, Price aur Rating ki lists se chunta hai. Natija foran badalta hai.
3. Search aur saare filters ek saath chalte hain. Course ko har shart poori karni hoti hai.
4. "Clear filters" se filters hat jate hain, search ka lafz rehta hai.

## Filters

| Filter | Kya chun sakte hain |
| --- | --- |
| Category | Admin ki banayi hui visible categories (AELP-137) |
| Level | Beginner, Intermediate, Advanced |
| Price | Free, Paid, Rs 1,000 / 2,500 / 5,000 tak (free bhi shamil) |
| Rating | 4, 3 ya 2 stars aur upar |

**Rating:** reviews abhi bane nahi, is liye kisi course ki rating nahi aur rating ka filter khali natija deta hai. Page yeh saaf batata hai. Koi rating khud se nahi banayi gayi. Reviews ki story mein `rating` bharegi to filter khud chal parega.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Address se filters parhna aur check karna | `server/src/validators/catalog.js` |
| Filters ko database ki search mein lagana | `server/src/services/courseSearch.js` |
| `rating` ka khana | `server/src/models/Course.js` |
| Chips aur lists | `web/src/components/CourseFilters.jsx` |
| Address, search aur filters ko jorna | `web/src/components/CourseBrowser.jsx` |
| Price aur rating ki lists | `web/src/config/courses.js` |
| Tests | `server/test/catalog.test.js`, "is filtered by category, level, price and rating" |

## API

`GET /api/courses?q=basics&category=design&level=Beginner&price=2500&rating=4&page=1`

`price`: `free`, `paid`, ya sab se zyada price rupees mein.

## Yeh aise kyun banaya

- **Filter server karta hai, browser nahi.** Browser ke paas sirf 12 courses hote hain, is liye wahan filter karne se baqi reh jate.
- **Filters address mein hain,** is liye back button chalta hai aur link bhej sakte hain.
- **Main category mein us ki subcategories bhi aati hain.** "Design" se "Logos" ke courses bhi milte hain.
- **Address mein ghalat level, price ya rating ho to woh filter nahi lagta.** Category jo ab nahi rahi, khali natija deti hai.
- **Figma mein "Free" ka alag chip tha.** Woh Price ki list mein hai, taake ek kaam ke do button na hon.

## Chala kar dekhein

Kam az kam do published courses hon, alag category ya price ke. Phir `http://localhost:5173/courses` kholein aur filters badal kar address ko dekhein.

```powershell
cd D:\project_AELP\server
```

```powershell
npm.cmd test
```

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
git commit -m "AELP-18 Filter courses"
```

```powershell
git push https://AbdulBaqi2281@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Abdul Baqi ka naam hai.
