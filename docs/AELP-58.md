# AELP-58: Live classes ka schedule

**Story:** As an instructor, I want to schedule live classes so that students can attend at a planned time.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. Instructor side menu se "Live classes" kholta hai.
2. Google Meet ya Zoom mein meeting banata hai aur us ka link copy karta hai.
3. Form mein course, topic, date, time, length aur meeting link dalta hai, phir "Schedule class" dabata hai.
4. Class "Upcoming classes" mein aa jati hai, sab se qareeb wali upar.
5. "Edit" se tabdeeli aur "Cancel" se class khatam hoti hai. Cancel se pehle page poochta hai.
6. Class se 15 minute pehle "Start" aata hai, jo meeting naye tab mein kholta hai. Waqt shuru hone par "Live now" likha aata hai.
7. Khatam hone ke baad class "Past classes" mein chali jati hai.

## Rules

| Cheez | Rule |
| --- | --- |
| Course | Sirf apna course. Draft bhi chalega |
| Topic | 3 se 100 characters |
| Waqt | Pakistan ka waqt, aage ka, aur ek saal ke andar |
| Length | 30, 45, 60, 90, 120 ya 180 minute |
| Link | Sirf `https://` |
| Takrao | Ek instructor ki do classes ek waqt par nahi ho sakti |
| Shuru hone ke baad | Na edit, na cancel |
| Had | Ek instructor ki 100 upcoming classes |

## Code kahan hai

| Kaam | File |
| --- | --- |
| Hadein | `server/src/config/liveClasses.js` |
| Class ka record | `server/src/models/LiveClass.js` |
| Form ke checks | `server/src/validators/liveClass.js` |
| List, banana, badalna, cancel | `server/src/controllers/liveClassController.js` |
| Addresses | `server/src/routes/liveClass.js` |
| Pakistan ke waqt ka hisaab | `server/src/utils/day.js`, `web/src/lib/format.js` |
| Page | `web/src/pages/InstructorLiveClasses.jsx` |
| Form | `web/src/components/LiveClassForm.jsx` |
| Tests | `server/test/liveClass.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `GET /api/instructor/live-classes` | Upcoming classes, aakhri 20 purani classes, apne courses aur hadein |
| `POST /api/instructor/live-classes` | Class banana |
| `PUT /api/instructor/live-classes/:id` | Badalna |
| `DELETE /api/instructor/live-classes/:id` | Cancel karna |

## Yeh aise kyun banaya

- **Apna video system nahi, sirf link.** Live video ke liye alag bara system chahiye. Google Meet aur Zoom yeh kaam pehle se karte hain.
- **Sirf `https` link,** kyunke `javascript:` jaisa link student ke browser mein code chala sakta hai.
- **Database mein exact waqt (UTC) save hota hai,** aur page usay Pakistan ke waqt mein dikhata hai. Is liye kisi aur mulk se kholne par bhi waqt ghalat nahi hota.
- **Takrao do jagah rukta hai.** Pehle server dekhta hai ke us waqt koi aur class to nahi. Double click par do requests ek sath aayein to database ka unique index doosri ko rok deta hai.
- **"Shuru ho gayi ya nahi" server dekhta hai,** browser ki ghari nahi.
- **Course badla nahi ja sakta.** Us ke liye class cancel kar ke nayi banayein, taake class us ke students se alag na ho.
- **Course delete ho to us ki classes bhi delete hoti hain.**

## Abhi kya nahi hai

- Students ko class abhi nazar nahi aati, kyunke enroll hona AELP-21 mein aayega. Tab link sirf enrolled students ko milega.
- Class banne ya cancel hone par kisi ko email ya notification nahi jati.
- Recording nahi hai. Woh Google Meet ya Zoom mein khud karni hogi.
- Website yeh check nahi karti ke link wali meeting asal mein maujood hai.

## Figma se farq (screen 043)

- "Meeting link" izafi hai, aur "Record this class" aur "Past recordings" nahi hain. Recording ki jagah "Past classes" hai.
- "notify enrolled students" nahi likha, kyunke notification abhi nahi hai.
- Students ki ginti nahi hai, kyunke abhi koi enroll nahi ho sakta.
- "Cancel" aur "Live now" izafi hain.

## Chala kar dekhein

```powershell
cd D:\project_AELP\server
```

```powershell
npm.cmd test
```

Server aur website chal rahe hon to instructor account se login karein aur "Live classes" kholein. Kam az kam ek course pehle se hona chahiye.

## Commit aur push (Ibrahim Sajid)

**1. Naam check karein.** `Ibrahim Sajid` aana chahiye:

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
git commit -m "AELP-58 Schedule live classes"
```

```powershell
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Ibrahim ka naam hai.
