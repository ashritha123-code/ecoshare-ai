/* Firebase Cloud Messaging Service Worker for EcoShare AI */
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-messaging-compat.js');

// Initialize with runtime query parameters or fallback defaults; Firebase SDK
// automatically binds push events when configured via firebaseConfig.
const urlParams = new URLSearchParams(self.location.search);
const apiKey = urlParams.get('apiKey');
const projectId = urlParams.get('projectId');
const messagingSenderId = urlParams.get('messagingSenderId');
const appId = urlParams.get('appId');

if (apiKey && projectId && messagingSenderId && appId) {
  firebase.initializeApp({
    apiKey,
    projectId,
    messagingSenderId,
    appId,
  });

  const messaging = firebase.messaging();
  messaging.onBackgroundMessage((payload) => {
    const title = (payload.notification && payload.notification.title) || 'EcoShare AI Update';
    const options = {
      body: (payload.notification && payload.notification.body) || 'You have a new resource sharing update.',
      icon: '/favicon.ico',
    };
    self.registration.showNotification(title, options);
  });
}
