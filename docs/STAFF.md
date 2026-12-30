# Staff accounts by invitation

**Story:** As a Super admin, I want to invite staff with their own accounts and roles so that nobody needs a student or instructor account to run the platform.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## Kya badla

Pehle ek student ya instructor ko command se admin banate thay. Ab staff ka account bilkul alag hai: apni login, apna page, aur koi course khareedna ya parhana nahi. Purani command `make-admin` hata di gayi hai. Jin user accounts par purana "admin" role hai woh normal chalte rahenge, magar un se admin ke pages nahi khulte. Database mein kuch delete nahi hua.

## Pehla Super admin banayein

Yeh sirf ek dafa karna hai. **Aisi email chahiye jis ka website par account nahi hai.** Gmail mein apni email ke `@` se pehle `+staff` laga dein, jaise `meranaam+staff@gmail.com`. Emails usi inbox mein aati hain.

```powershell
cd D:\project_AELP\server
```

```powershell
npm.cmd run create-super-admin -- meranaam+staff@gmail.com Mera Naam
```

1. Terminal mein ek link aayega. Website chala kar woh link browser mein kholein aur password rakhein. Link ek dafa chalta hai, 48 ghante tak. Kisi ko na dein.
2. `http://localhost:5173/staff/login` par email aur password likhein.
3. 6 number ka code email mein aata hai. Agar email set nahi to code us terminal mein aata hai jahan server chal raha hai.

Ghalat email likh di? Pehli login se pehle command dobara chala dein, naya account purane ki jagah le lega. Pehli login ke baad command mana kar deti hai.

## Staff kya karta hai

| Role | Kya khol sakta hai |
| --- | --- |
| Super admin | Sab kuch, "Staff" aur "Activity log" bhi |
| Moderator | Course reviews aur Categories |
| Finance officer | Refunds |

1. Super admin "Staff" page par naam, email aur role likh kar invitation bhejta hai.
2. Us shakhs ko email mein link milta hai. Woh apna password khud rakhta hai.
3. Super admin "Manage" se role badal sakta hai, account band ya chalu kar sakta hai, invitation dobara bhej ya cancel kar sakta hai.
4. "Activity log" mein likha hota hai ke kis ne kab kya kiya.

## Rules

| Rule | Kya hota hai |
| --- | --- |
| Email | Ek email ya user ki hoti hai ya staff ki, dono ki nahi |
| Invitation link | Ek dafa, 48 ghante. Naya link purane ko band kar deta hai |
| Password bhool gaye | "Forgot password?" se link, ek ghante ka |
| Login | Password, phir email ka code (10 minute, 5 koshishein) |
| 5 ghalat password | Account 15 minute ke liye band |
| Session | 12 ghante, ya browser band hone tak |
| Role badla ya account band hua | Woh shakhs foran har jagah se logout |
| Apna account | Khud nahi badal sakte, doosra Super admin badalta hai |
| Aakhri Super admin | Kabhi khatam nahi hota |
| Activity log | Website se koi badal ya delete nahi kar sakta |

## Code kahan hai

| Kaam | File |
| --- | --- |
| Roles aur un ki permissions | `server/src/config/staff.js` |
| Staff ka model | `server/src/models/Staff.js` |
| Log ka model aur likhna | `server/src/models/Activity.js`, `server/src/services/activity.js` |
| Invitation, link, role badalna | `server/src/services/staff.js` |
| Login cookie | `server/src/services/staffSession.js` |
| Har request ki permission | `server/src/middleware/requireStaff.js` |
| Login ki API | `server/src/controllers/staffAuthController.js`, `server/src/routes/staff.js` |
| Staff page ki API | `server/src/controllers/staffController.js`, `server/src/routes/admin.js` |
| Pehla Super admin | `server/scripts/create-super-admin.js` |
| Login pages | `web/src/pages/StaffLogin.jsx`, `StaffSetPassword.jsx`, `StaffForgotPassword.jsx` |
| Staff aur log ke pages | `web/src/pages/AdminStaff.jsx`, `AdminActivity.jsx`, `AdminHome.jsx` |
| Menu aur login ki halat | `web/src/layouts/StaffLayout.jsx`, `web/src/context/StaffContext.jsx` |
| Tests | `server/test/staff.test.js` |

## API

| Request | Kaun | Kaam |
| --- | --- | --- |
| `POST /api/staff/login` | Sab | Password check, code bhejna |
| `POST /api/staff/login/code` | Sab | Code check, login |
| `POST /api/staff/logout`, `GET /api/staff/me` | Staff | Logout, apna account |
| `POST /api/staff/forgot-password` | Sab | Naye password ka link |
| `POST /api/staff/link`, `POST /api/staff/set-password` | Link wala | Link dekhna, password rakhna |
| `GET`, `POST /api/admin/staff` | Super admin | List, invitation |
| `POST`, `DELETE /api/admin/staff/:id/invitation` | Super admin | Dobara bhejna, cancel |
| `PUT /api/admin/staff/:id/role`, `/status` | Super admin | Role, band ya chalu |
| `GET /api/admin/activity` | Super admin | Log parhna |

## Yeh aise kyun banaya

- **Alag collection.** `Staff` aur `User` do alag cheezein hain, is liye user ka koi raasta staff ke haq nahi de sakta. Cookie bhi alag hai.
- **Permission server par.** Menu sirf asani ke liye chhupta hai. Har request par server database se role parhta hai.
- **Link ka sirf hash save hota hai.** Database dekhne wala bhi link nahi bana sakta. Link ka raaz `#` ke baad hai, jo browser server ko nahi bhejta.
- **Do cheezein login ke liye.** Password chori ho jaye to bhi email ke code ke baghair login nahi hota.
- **Ghalat login ka jawab hamesha ek jaisa hai,** taake koi pata na laga sake ke kaun si email staff ki hai.
- **Kaam aur log ek transaction mein.** Ya dono save hote hain ya koi nahi, is liye log mein kabhi kuch reh nahi jata.
- **Aakhri Super admin.** Do Super admin ek hi waqt ek doosre ko band karein to transaction un mein se ek ko rok deti hai. Test isi ko check karta hai.
- **Apna course koi approve nahi kar sakta.** Staff ke paas course hota hi nahi, phir bhi server email mila kar check karta hai.

## Abhi kya nahi hai

- Dispute officer, Verification officer aur Support agent. Yeh apne modules ke sath aayenge.
- Login code ke ilawa koi app wala two-step login. Figma ka "Two-step login" column is liye nahi, kyunke code sab ke liye lazmi hai.
- Activity log mein search ya filter, aur is story se pehle ke faisle.
- Jo database ko seedha khol sakta hai woh log badal sakta hai. Website se koi nahi.
- Koi jaan boojh kar 5 ghalat password likhe to asli staff bhi 15 minute login nahi kar sakta.

## Chala kar dekhein

1. Upar wale tareeqe se Super admin banayein aur login karein.
2. "Staff" par ek aur nayi email ko Moderator banayein. Email set nahi to link server ke terminal mein aata hai.
3. Woh link private window mein kholein, password rakhein, login karein. Menu mein sirf Course reviews aur Categories hon.
4. Pehli window mein us ka role Finance officer karein. Doosri window mein kisi link par click karein: login page aana chahiye.
5. "Activity log" mein yeh sab likha ho.

```powershell
cd D:\project_AELP\server
```

```powershell
npm.cmd test
```

## Commit aur push (Ibrahim Sajid)

**1. Naam check karein.** Jawab `Ibrahim Sajid` hona chahiye:

```powershell
cd D:\project_AELP
```

```powershell
git config user.name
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
git commit -m "Add staff accounts by invitation"
```

```powershell
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Ibrahim Sajid ka naam hai.
