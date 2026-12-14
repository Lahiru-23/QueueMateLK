# QueueMate LK – Smart Appointment & Live Queue Management

QueueMate LK is a cross-platform mobile application developed using React Native and Expo. It helps customers book appointments and manage their waiting time through a digital queue management system.

The application also provides an admin interface to monitor and manage customer queues in real time.

## Main Features

### Customer Features
- Customer authentication and login.
- Book appointments.
- View appointment details.
- Update existing appointments.
- Delete appointments.
- Demo Check-in for eligible appointments.
- Generate queue tickets after check-in.
- View live queue status.
- Receive real-time queue status updates.

### Admin Features
- Admin authentication and login.
- View customer queue tickets.
- Monitor waiting customers.
- Update queue status.
- Manage queue progress.
- Mark queue tickets as completed.

## Technologies Used

| Technology | Purpose |
|---|---|
| React Native | Mobile application development |
| Expo | Cross-platform development platform |
| TypeScript | Application programming |
| Expo Router | Navigation |
| Firebase Authentication | User authentication |
| Firebase Firestore | Cloud database and real-time updates |
| Git & GitHub | Version control and source code management |

## Application Architecture

The application follows a client-side mobile architecture integrated with Firebase services.

- **Frontend:** React Native with Expo.
- **Authentication:** Firebase Authentication.
- **Database:** Cloud Firestore.
- **Navigation:** Expo Router.
- **Real-time Updates:** Firestore subscriptions.

## Installation and Setup

### Prerequisites
- Node.js
- npm
- Android Studio (for Android Emulator)
- Expo development environment

### 1. Clone the Repository

```bash
git clone https://github.com/Lahiru-23/QueueMateLK.git
```

### 2. Navigate to the Project

```bash
cd QueueMateLK
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Firebase

Create or use a Firebase project and configure the required Firebase Authentication and Cloud Firestore services.

Add the required Firebase configuration to the project's Firebase configuration file.

Do not upload private credentials or sensitive configuration values to a public repository.

### 5. Start the Application

```bash
npx expo start
```

You can run the application using an Android Emulator or a compatible device.

## Android Build

An Android APK was generated using Expo Application Services (EAS Build) and successfully installed and tested on the Pixel 10 Android Emulator.

**Android Build:**

[Download / Install QueueMate LK APK](https://expo.dev/accounts/lahiru_udara/projects/QueueMateLK/builds/9e4f3cd0-3e05-4ad7-89c4-955a32c28a4d)

## Testing

The following application features were tested on the Android build:

- Customer login.
- Appointment Create, Read, Update and Delete operations.
- Demo Check-in and queue ticket generation.
- Admin queue management.
- Real-time queue status updates.
- Queue ticket completion.

## Project Repository

GitHub: https://github.com/Lahiru-23/QueueMateLK

## Developer

Developed as an individual coursework project for:

**Module:** ITS 2127 – Advanced Mobile Developer  
**Coursework:** Final Examination Assignment  
**Project:** QueueMate LK – Smart Appointment & Live Queue Management Mobile Application
