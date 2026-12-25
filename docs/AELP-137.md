# AELP-137: Course categories

**Story:** As an admin, I want to manage course categories so that learning content stays organized.
**Assignee:** Abdul Baqi

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## Pehle admin banayein

Website se koi admin nahi ban sakta. Is ke liye ek chhota script hai:

1. Website par normal sign up karein aur email verify karein. Purana verified account bhi chalega.
2. `server` folder mein yeh chalayein, apni email ke sath:

```powershell
cd D:\project_AELP\server
npm.cmd run make-admin -- email@example.com
```

3. "is now an admin" likha aana chahiye. Phir website ka page reload karein.

Script us database mein kaam karta hai jo `server/.env` mein likha hai. Account ke purane roles bhi rehte hain. Aise account ko login ke baad role choose karna hota hai, aur upar "Switch role" ka button aata hai.

## Admin kya karta hai

1. Sidebar mein "Categories" kholta hai (`/admin/categories`).
2. Category add karta hai: naam, parent category, description, aur students ko dikhani hai ya nahi.
3. "Edit" se category badalta, chhupata, dikhata ya delete karta hai.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Admin banane ka script | `server/scripts/make-admin.js` |
| Roles ki list | `server/src/config/roles.js`, `web/src/config/roles.js` |
| Category ka model | `server/src/models/Category.js` |
| Categories ki API | `server/src/controllers/categoryController.js` |
| Admin ke raste | `server/src/routes/admin.js` |
| Form ke rules | `server/src/validators/category.js` |
| Address wala naam (slug) | `server/src/utils/slug.js` |
| Courses ki ginti | `server/src/services/courseCount.js` |
| Page aur form | `web/src/pages/AdminCategories.jsx`, `web/src/components/CategoryForm.jsx` |
| Tests | `server/test/category.test.js` |

## API

| Request | Kaun | Kaam |
| --- | --- | --- |
| `GET /api/categories` | Sab | Sirf visible categories |
| `GET /api/admin/categories` | Admin | Sab categories |
| `POST /api/admin/categories` | Admin | Nayi category |
| `PUT /api/admin/categories/:id` | Admin | Category badalna |
| `DELETE /api/admin/categories/:id` | Admin | Category delete karna |

## Rules

- Naam 2 se 60 characters. "Design" aur "design" ek hi naam hain, is liye doosra nahi banta.
- Sirf ek level: jis category ka parent hai, woh khud parent nahi ban sakti.
- Category tab delete hoti hai jab us mein na subcategories hon na courses.
- Parent chhupane se us ki subcategories bhi students se chhup jati hain.

## Yeh aise kyun banaya

- **Admin role sign-up ki list mein nahi hai.** `SIGNUP_ROLES` alag hai aur `ACCOUNT_ROLES` alag. Koi API admin role nahi de sakti, sirf script de sakta hai, aur script chalane ke liye server ki files chahiye.
- **Har request par server role check karta hai.** Website par page chhupana kafi nahi, kyunke koi seedha API ko request bhej sakta hai.
- **Naam database khud unique rakhta hai.** Do log ek sath wohi naam save karein to bhi ek hi banta hai.
- **Slug naam badalne par nahi badalta,** taake purane links kaam karte rahein.
- **Courses 0 hain kyunke courses abhi bane hi nahi.** Ginti `courseCount.js` mein hogi, AELP-55 usay bharega.

## Figma se farq (screen 084)

- Table mein asli data aata hai, Figma ke namoone (Development 12, Design 8) nahi dale. Shuru mein list khaali hai.
- Subcategory ke naam ke neeche us ka parent likha aata hai.
- "Edit" dabane par right wala card "Edit category" ban jata hai, "Cancel" aur "Delete" ke sath. Is ki Figma screen nahi thi.

## Chala kar dekhein

```powershell
cd D:\project_AELP\server
npm.cmd test
```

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
git commit -m "AELP-137 Add course categories"
git push https://AbdulBaqi2281@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Abdul Baqi ka naam hai.

Agli stories AELP-55, 56, 60 aur 59 bhi Abdul Baqi ki hain, is liye naam na badlein.
