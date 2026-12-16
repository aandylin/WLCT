AI calorie camera on the Food tab

The app in lift-tracker/App.js is a single Expo screen with a bottom tab bar (Log, History, Progress) and AsyncStorage under lift-tracker:v1. Meals will use that same store and a new fourth tab, so existing sets stay intact.

Screen

Add a Food tab on the existing bottom bar. That screen shows today’s calorie and macro totals plus the meals logged today. A Scan meal button stays pinned at the bottom of the Food screen, just above the tab bar.

Tapping it opens a full-screen camera (expo-camera). The shutter sits at the bottom of the phone. After the shot, the user sees the photo and an Analyze action. While Gemini runs, the button shows a loading state. If the camera permission is denied, the screen explains how to enable it.

flowchart LR
  shutter[Shutter at bottom] --> photo[Resize JPEG]
  photo --> gemini[Gemini Flash]
  gemini --> review[Editable macros]
  review --> save[AsyncStorage meals]
  save --> today[Today totals on Food tab]

Gemini

Call the Gemini generateContent API from the phone with EXPO_PUBLIC_GEMINI_API_KEY in a local .env (Expo exposes EXPO_PUBLIC_ vars to the app). Add .env to lift-tracker/.gitignore and a .env.example with an empty key. The key is in the client, which is fine for this personal app and should not be shipped as a public build.

Before upload, shrink the photo with expo-image-manipulator (about 1024px wide, JPEG) and send it as inline base64. Ask Gemini Flash for JSON only: each visible food’s name, portion guess, calories, protein, carbs, and fat, plus a short assumption note. If the photo is not food, return an empty list and that note. The app adds up the totals itself.

Model id lives in one constant so it can be swapped (default gemini-2.5-flash).

Review and save

Show the estimate before it is stored. The user can edit each item’s name and numbers, or discard the photo. Saving writes a meal:





id, date (YYYY-MM-DD, same today() as sets), ts



items: name, portion, calories, protein, carbs, fat



notes



a small local photo file path (not the raw base64 in AsyncStorage)

Load path stays backward compatible: meals defaults to [] when missing. Save writes { sets, unit, meals } to the same key.

Today’s header sums calories and protein / carbs / fat. A meal row can be deleted the same way a set can. Estimates stay labeled as approximate; the edit step is how a bad portion gets corrected.

Files





lift-tracker/App.js: meals state, persist it, render the Food tab.



New lift-tracker/food.js: Food screen, camera, Gemini call, review form.



lift-tracker/app.json: expo-camera plugin and camera permission text for iOS and Android.



Dependencies via Expo: expo-camera, expo-image-manipulator, expo-file-system.

Camera is for the iOS and Android builds. The web target will show a short “use the phone app” message instead of a viewfinder.