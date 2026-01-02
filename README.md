# imgconv

This is a learning project to explore React Native/Expo. It performs basic image conversion (format change + resize) and supports only Web and Android.

This project was created for me to experiment with React Native features, so I do not recommend using it.

## Platforms

- Web (Expo Router)
- Android (image picker + conversion preview)
- iOS: not supported

## Setup

```bash
npm install
npx expo install expo-image-picker expo-image-manipulator
```

## Run

### Web: `npm run web`

![web-sample](./doc/images/web-sample.png)

### Android: `npm run android`

<img src="./doc/images/android-sample.jpg" alt="android-sample" width="270" />

## How it works

- Web: Drag & drop or select an image, choose format/size, convert, and see original vs converted side by side.
- Android: Pick an image, choose format/resize preset, convert, and preview both.
