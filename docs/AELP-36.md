# AELP-36: Course wishlist

**Story:** As a student, I want to add courses to a wishlist so that I can find them again later.
**Assignee:** Abdul Baqi

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. Student course ke page par "Add to wishlist" dabata hai. Button "Remove from wishlist" ban jata hai.
2. Dashboard mein "My learning" ka "Wishlist" tab kholta hai. Aakhri save kiya hua course sab se pehle hai.
3. Card par click se course khulta hai, "Remove" se list se hat jata hai.

Visitor ko button ki jagah "Log in or sign up to save this course for later" nazar aata hai. Login ke baad woh usi course par wapas aata hai.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Ek saved course ka record | `server/src/models/WishlistItem.js` |
| Save, remove, list | `server/src/controllers/wishlistController.js` |
| Student ke routes | `server/src/routes/student.js` |
| Button | `web/src/components/WishlistButton.jsx` |
| Page | `web/src/pages/StudentWishlist.jsx` |
| Tests | `server/test/wishlist.test.js` |

## API

Sab ke liye login aur student ka role zaroori hai.

| Request | Kaam |
| --- | --- |
| `GET /api/student/wishlist` | Saved courses |
| `PUT /api/student/wishlist/:id` | Save karna |
| `DELETE /api/student/wishlist/:id` | Hatana |
| `GET /api/student/courses/:id/state` | Kya yeh course saved hai |

## Yeh aise kyun banaya

- **Ek course ek hi dafa save hota hai.** Database mein user aur course par unique index hai, is liye das dafa jaldi jaldi click karne par bhi ek hi record banta hai.
- **PUT aur DELETE dobara bhejne se kuch nahi bigarta.** Do tabs mein bhi button theek chalta hai.
- **User ki id kabhi website se nahi aati.** Server login wale user ki list use karta hai, is liye koi doosre ki wishlist nahi dekh sakta.
- **Unpublished course list se chup jata hai lekin saved rehta hai.** Page batata hai ke kitne courses abhi available nahi. Dobara publish hone par wapas nazar aata hai.
- **Wishlist alag collection mein hai,** profile ke andar nahi, taake profile save karte waqt wishlist na badle.

## Abhi kya nahi hai

- Course sasta hone par email nahi jati.
- Figma mein Wishlist "My learning" ka ek tab hai. "My learning" AELP-23 mein banega, tab tak yeh alag page hai.

## Chala kar dekhein

Student account se koi published course kholein, "Add to wishlist" dabayein, phir "Wishlist" kholein.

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
git commit -m "AELP-36 Course wishlist"
```

```powershell
git push https://AbdulBaqi2281@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Abdul Baqi ka naam hai.
