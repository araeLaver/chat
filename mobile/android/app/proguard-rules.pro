# BEAM Messenger Production R8 / ProGuard Rules
-keep public class com.horcrux.svg.** { *; }
-keep class com.facebook.soloader.** { *; }
-keep class com.facebook.hermes.** { *; }
-keep class com.facebook.jni.** { *; }
-keep class com.facebook.yoga.** { *; }
-keep class com.facebook.react.** { *; }
-keep class com.beam.chat.** { *; }

# Keep OkHttp / Okio / WebSocket & Networking
-dontwarn okhttp3.**
-dontwarn okio.**
-dontwarn javax.annotation.**
-dontwarn org.conscrypt.**
-dontwarn org.bouncycastle.**
-dontwarn org.openjsse.**

# Keep React Native community & gesture/screens libraries
-keep class com.swmansion.** { *; }
-keep class com.reactnativecommunity.** { *; }
-keep class com.oblador.vectoricons.** { *; }
-dontwarn com.facebook.react.**
-dontwarn com.swmansion.**
-dontwarn com.reactnativecommunity.**
