const fs = require('fs');
const path = require('path');

const hasIosFirebase = fs.existsSync(
  path.join(__dirname, 'ios', 'GoogleService-Info.plist'),
);

module.exports = {
  dependencies: hasIosFirebase
    ? {}
    : {
        '@react-native-firebase/app': {
          platforms: {
            ios: null,
          },
        },
        '@react-native-firebase/messaging': {
          platforms: {
            ios: null,
          },
        },
      },
};
