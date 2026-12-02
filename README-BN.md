# Self Future Online Work — প্রাথমিক প্রজেক্ট

## এই প্যাকেজে যা আছে
- আপনার দেওয়া `index.html`, `app.js`, Firebase config, database rules ও Capacitor config
- নতুন responsive `style.css`
- প্রাথমিক `service-worker.js`
- Capacitor ও স্থানীয় preview-এর `package.json`

## স্থানীয়ভাবে ওয়েব অ্যাপ চালানো
1. Node.js LTS ইনস্টল করুন।
2. এই ফোল্ডারে Terminal খুলুন।
3. `npm install` চালান।
4. `npm start` চালান।
5. ব্রাউজারে `http://localhost:8080` খুলুন।

## Android প্রজেক্ট তৈরি
1. Android Studio ও Android SDK ইনস্টল করুন।
2. `npm install` চালান।
3. প্রথমবার: `npm run android:add`
4. প্রতিবার ওয়েব কোড বদলালে: `npm run android:sync`
5. `npm run android:open` চালিয়ে Android Studio খুলুন।
6. Android Studio থেকে Build > Generate Signed Bundle / APK নির্বাচন করুন।

## GitHub-এ আপলোড
1. GitHub-এ `self-future-online-work` নামে একটি private repository তৈরি করুন।
2. এই ফোল্ডারের সব ফাইল repository-তে push করুন।
3. Firebase service-account key, payment secret বা signing keystore GitHub-এ commit করবেন না।

## এখনো অসম্পূর্ণ
এই starter pack production-ready নয়। ৳৫০ bonus, account activation, package purchase/payment verification, product orders, recharge API, minute/data bundle API, multiple admin/support management এবং secure Cloud Functions এখনো তৈরি ও পরীক্ষা করতে হবে।

## নিরাপত্তা
- Firebase Realtime Database Rules deploy করার আগে সম্পূর্ণ পরীক্ষা করুন।
- Wallet/bonus/payment পরিবর্তন শুধু trusted Cloud Functions থেকে হবে।
- Firebase Admin SDK service-account key কখনো frontend বা public repository-তে রাখবেন না।
- বাস্তব পেমেন্ট চালুর আগে অনুমোদিত merchant account ও provider API integration প্রয়োজন।
