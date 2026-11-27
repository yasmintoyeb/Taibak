# របៀបដំឡើងប្រព័ន្ធ Admin សម្រាប់ Taibak (Supabase + Vercel)

ថត (folder) នេះមានគ្រប់ឯកសារដែលត្រូវការ។ `index.html` ក្នុងថតនេះ គឺជា `index.html` ដើមរបស់អ្នក ដែលបានបន្ថែមតែ ៤ បន្ទាត់ប៉ុណ្ណោះ (ផ្សេងពីនេះមិនមានការកែអ្វីទេ)។

## ជំហាន ១ — បង្កើតគណនី Supabase
1. ចូល https://supabase.com ហើយចុច **Start your project** (ចូលជាមួយ GitHub ឬ Email)។
2. ចុច **New project** បញ្ចូលឈ្មោះ (ឧ. `taibak`) ដាក់ **Database Password** (សូមចាំវា) ជ្រើសរើស Region ជិតកម្ពុជា (ឧ. Singapore) រួចចុច **Create new project**។
3. រង់ចាំ ១-២ នាទីឱ្យវាបង្កើតរួច។

## ជំហាន ២ — បង្កើតមូលដ្ឋានទិន្នន័យ
1. នៅម៉ឺនុយខាងឆ្វេងចុច **SQL Editor** រួចចុច **New query**។
2. បើកឯកសារ `supabase-setup.sql` ចម្លង (copy) អត្ថបទទាំងអស់ មកដាក់ក្នុង SQL Editor។
3. ចុច **Run**។ ត្រូវមានសារថា Success។ **ដំណើរការតែម្តងគត់** (បើ Run ម្តងទៀតនឹងមាន error ដោយសារវាមានរួចហើយ)។

## ជំហាន ៣ — បង្កើតគណនី Admin
1. ចុច **Authentication** → **Users** → **Add user** → **Create new user**។
2. បញ្ចូល Email និងពាក្យសម្ងាត់ខ្លាំង ហើយធីក **Auto Confirm User** រួចចុច **Create user**។
3. បិទការចុះឈ្មោះសាធារណៈ៖ **Authentication** → **Sign In / Providers** (ឬ **Settings**) → បិទ **Allow new users to sign up** → **Save**។
4. ត្រឡប់ទៅ **SQL Editor** → **New query** ដាក់កូដនេះ (ប្តូរ Email ជា Email របស់អ្នកពិតប្រាកដ) ហើយចុច **Run**៖

```sql
insert into admins (user_id) select id from auth.users where email = 'YOUR_EMAIL_HERE';
```

មានតែគណនីដែលនៅក្នុងតារាង `admins` ប៉ុណ្ណោះដែលអាចកែប្រែគេហទំព័របាន។

## ជំហាន ៤ — ដាក់ Key ក្នុង `config.js`
1. ក្នុង Supabase ចុច **Project Settings** (រូបស្ពាន់ដ្ឋាន) → **API**។
2. ចម្លង **Project URL** និង **anon public** key។
3. បើកឯកសារ `config.js` ជំនួសពាក្យ `https://YOUR-PROJECT.supabase.co` និង `YOUR-ANON-PUBLIC-KEY` ដោយតម្លៃដែលអ្នកចម្លង។
4. **កុំប្រើ** `service_role` key ដាច់ខាត។

## ជំហាន ៥ — ដាក់ឯកសារក្នុងគម្រោង Taibak
1. ចម្លងឯកសារ **ទាំងអស់** ក្នុងថតនេះ (លើកលែង `SETUP.md`, `SETUP-KM.md` និង `supabase-setup.sql` ក៏អាចទុកក៏បាន) ទៅដាក់ក្នុងថត `Taibak` ជាប់នឹង `index.html` ដើម។
2. ពេលវាសួរថា replace `index.html` សូមជ្រើសរើស **Replace** (ព្រោះ `index.html` ថ្មីមានតែ ៤ បន្ទាត់បន្ថែមប៉ុណ្ណោះ)។
3. ឯកសារដែលត្រូវមានក្នុង Taibak៖ `admin.html`, `admin.js`, `config.js`, `cms.js`, `cms.css`, `index.html`។

## ជំហាន ៦ — ផ្ញើឡើង Vercel
ប្រើ Git៖

```bash
cd Taibak
git add .
git commit -m "Add admin panel"
git push
```

Vercel នឹង deploy ឡើងវិញដោយស្វ័យប្រវត្តិ (រង់ចាំប្រហែល ១ នាទី)។

## ជំហាន ៧ — ប្រើប្រាស់
បើក `https://taibak.vercel.app/admin.html` ហើយចូលដោយ Email និងពាក្យសម្ងាត់ Admin។

- **Posts** — បង្កើតអត្ថបទ/ព័ត៌មានថ្មីជាមួយរូបភាព កែ ឬលុបបាន។ វានឹងបង្ហាញជា "News & Updates" លើផ្នែក Reports។
- **Text** — កែអត្ថបទ ចំណងជើង លេខទូរស័ព្ទ អ៊ីមែល អាសយដ្ឋាន។ ចុច **Reset to original** ដើម្បីត្រឡប់ទៅអត្ថបទដើម។
- **Images** — ប្តូររូបភាព (About, QR Code, រូបសកម្មភាព, រូបនៅរង្វង់ទំព័រដើម)។

## ចំណាំ
- រូបភាពត្រូវតូចជាង 5 MB។
- វីដេអូ មិនអាចកែក្នុង Admin បានទេ (ធំពេក) ត្រូវប្តូរក្នុងកូដ។
- បើចង់ឱ្យកែផ្នែកផ្សេងទៀតបាន សូមប្រាប់ខ្ញុំ ខ្ញុំនឹងបន្ថែមក្នុង `config.js`។
- ទំព័រ `account.html` (Sign in / Sign up) ដើម គ្រាន់តែជាគំរូ មិនទាក់ទងនឹង Admin ទេ។

## បើមានបញ្ហា
- **Login មិនចូល** — ពិនិត្យ Email/ពាក្យសម្ងាត់ និងថាបាន Run ជំហាន ៣ ចំណុច ៤ ហើយឬនៅ។
- **សារ "This account is not an admin"** — មានន័យថាមិនទាន់បាន Run បន្ទាត់ `insert into admins` ឬប្រើ Email ខុស។
- **កែហើយមិនឃើញលើគេហទំព័រ** — ពិនិត្យថាបានដាក់ URL និង anon key ត្រឹមត្រូវក្នុង `config.js` ហើយបាន push ឡើង Vercel រួច។ បន្ទាប់មក Refresh (Ctrl+F5)។
