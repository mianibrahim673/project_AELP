# AELP-26: Live class se pehle reminder

**Story:** Student ko live class se pehle reminder milta hai, taake class miss na ho.
**Assignee:** Abdul Baqi

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User ko kya milta hai

1. Class se taqreeban 1 ghanta pehle student ke menu mein **"Notifications (1)"** aata hai.
2. Page par "Today" aur "Earlier" mein reminders hain. Reminder dabane se class ka page khulta hai (AELP-25).
3. "Mark all as read" se sab parhe hue ho jate hain.
4. Sath mein ek email bhi jati hai, agar server par email ki settings hain.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Reminder banana aur email bhejna | `server/src/services/reminders.js` |
| Email ka text | `server/src/services/mailer.js` |
| Reminder ka model | `server/src/models/Notification.js` |
| Aaj kitni emails gayin | `server/src/models/ReminderCount.js` |
| API | `server/src/controllers/notificationController.js` |
| Waqt aur limit | `server/src/config/liveClasses.js` |
| Page | `web/src/pages/StudentNotifications.jsx` |
| Menu ka number | `web/src/context/NotificationContext.jsx` |
| Tests | `server/test/reminders.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `GET /api/student/notifications` | Aakhri 50 reminders |
| `PUT /api/student/notifications/:id/read` | Ek reminder parha hua |
| `PUT /api/student/notifications/read` | Sab parhe hue |

## Yeh kaise kaam karta hai

Server har 60 second baad dekhta hai ke agle 1 ghante mein kaun si class shuru hogi. Us course ke jis student ka reminder abhi nahi bana, us ka bana deta hai. Phir jin reminders ki email kisi server ne nahi li, un ki email bhejta hai.

## Yeh aise kyun banaya

- **Ek reminder do dafa nahi banta.** Student, class aur waqt par unique index hai. Server restart ho ya do server ek sath chalein, database doosra reminder qubool nahi karta.
- **Ek email do dafa nahi jati.** Server pehle database mein likhta hai ke yeh email main le raha hoon, phir bhejta hai. Email fail ho to dobara koshish nahi hoti, kyunke ho sakta hai woh pohanch chuki ho. Website par reminder phir bhi hota hai.
- **Class ka waqt badle to purana reminder hat jata hai** aur naye waqt se pehle naya aata hai. Class cancel ho to reminder bhi hat jata hai.
- **Aik din mein 200 reminder emails tak.** Brevo muft mein 300 deta hai. Baqi 100 signup aur password ke codes ke liye hain, warna naye log sign up na kar sakte.
- **Email mein link nahi hai.** Students ko aadat nahi honi chahiye ke email ke link se login karein.
- **90 din purane reminders** database khud mita deta hai.

## Abhi kya nahi hai

- Reminder sirf tab bante hain jab server chal raha ho.
- Class cancel hone ki alag khabar nahi jati. Jo email ja chuki ho woh wapas nahi ho sakti.
- Sirf students ke liye reminders hain. Student email band nahi kar sakta.

## Chala kar dekhein

1. Server aur website chalayein.
2. Instructor se aisi class banayein jo 30 minute baad shuru ho.
3. Enrolled student se login karein aur 1 se 2 minute rukein. Menu mein "Notifications (1)" aana chahiye.
4. Instructor se class ka waqt kal ka kar dein. Student ke page par reminder thori der mein hat jana chahiye.

```powershell
cd D:\project_AELP\server
```

```powershell
npm.cmd test
```

## Commit aur push (Abdul Baqi)

Pichli story bhi Abdul Baqi ki thi, is liye naam badalne ki zaroorat nahi.

**1. Naam check karein.** Jawab `Abdul Baqi` hona chahiye:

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
git commit -m "AELP-26 Reminders before a live class"
```

```powershell
git push https://AbdulBaqi2281@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Abdul Baqi ka naam hai.
