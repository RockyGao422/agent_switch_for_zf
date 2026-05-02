# 构建可直接安装的 Android APK

本指南按当前仓库状态重写，目标是从项目根目录构建出可在安卓手机上安装的 APK。

当前项目已经有：

- Vite / React 前端。
- Capacitor 配置：`capacitor.config.ts`。
- Android 工程目录：`android/`。
- 自定义原生桥文件已在 `android/app/src/main/...` 下。

不要再无脑执行“重新初始化 + 覆盖文件”的旧流程，否则容易覆盖当前 Android 工程或遇到不存在的路径。

## 0. 当前已知状态

Web 构建已验证通过：

```bash
npm run typecheck
npm run build
```

Android 工程当前缺少：

- `android/gradlew`
- `android/gradle/wrapper/gradle-wrapper.jar`

所以如果直接执行：

```bash
cd android && ./gradlew assembleDebug
```

会报：

```txt
no such file or directory: ./gradlew
```

本指南下面会给出两种构建方式：

- 推荐：Android Studio 打开 `android/` 构建。
- 命令行：先补 Gradle Wrapper，再构建。

## 1. 安装前置环境

### 1.1 安装 Android Studio

下载并安装：

https://developer.android.com/studio

打开 Android Studio 后，进入 SDK Manager，确认安装：

- Android SDK Platform 34，或项目当前 `compileSdkVersion` 对应版本。
- Android SDK Build-Tools。
- Android SDK Platform-Tools。
- Android Emulator，可选。

当前项目配置：

```txt
compileSdkVersion = 34
targetSdkVersion = 34
minSdkVersion = 23
```

### 1.2 安装 JDK 17

当前 Android 配置使用：

```txt
Android Gradle Plugin 8.2.0
Kotlin 1.9.20
Java target 17
```

推荐 JDK 17，不建议用 JDK 11，也不建议在当前配置下直接换 JDK 21。

macOS 使用 Homebrew：

```bash
brew install openjdk@17
```

Homebrew 安装后，macOS 不一定能通过 `/usr/libexec/java_home -v 17` 找到它。当前 Intel Homebrew 常见路径是：

```bash
/usr/local/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home
```

Apple Silicon Homebrew 常见路径是：

```bash
/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home
```

先确认你的路径：

```bash
brew --prefix openjdk@17
```

如果输出是 `/usr/local/opt/openjdk@17`，使用：

```bash
export JAVA_HOME="/usr/local/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home"
export PATH="$JAVA_HOME/bin:$PATH"
```

如果输出是 `/opt/homebrew/opt/openjdk@17`，使用：

```bash
export JAVA_HOME="/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home"
export PATH="$JAVA_HOME/bin:$PATH"
```

验证：

```bash
java -version
```

应该看到 `17.x`。

### 1.3 设置 Android SDK 环境变量

macOS Android Studio 默认 SDK 路径通常是：

```bash
$HOME/Library/Android/sdk
```

当前项目只需要 `platform-tools` 和 `emulator` 进入 PATH。不要把 PATH 行拆开执行。

当前终端临时生效：

```bash
export ANDROID_HOME="$HOME/Library/Android/sdk"
export PATH="$JAVA_HOME/bin:$PATH:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools"
```

验证：

```bash
adb version
echo "$ANDROID_HOME"
```

如果你安装了 Android Command-line Tools，并且存在：

```bash
$ANDROID_HOME/cmdline-tools/latest/bin
```

再额外加入：

```bash
export PATH="$PATH:$ANDROID_HOME/cmdline-tools/latest/bin"
```

不要单独执行类似下面这种残缺片段：

```bash
platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin
```

这会被 zsh 当成命令，导致 `no such file or directory`。

### 1.4 写入 zshrc

按你的 Homebrew 路径选择其一。

Intel Homebrew：

```bash
cat >> ~/.zshrc <<'EOF'
export JAVA_HOME="/usr/local/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home"
export ANDROID_HOME="$HOME/Library/Android/sdk"
export PATH="$JAVA_HOME/bin:$PATH:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools"
EOF
source ~/.zshrc
```

Apple Silicon Homebrew：

```bash
cat >> ~/.zshrc <<'EOF'
export JAVA_HOME="/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home"
export ANDROID_HOME="$HOME/Library/Android/sdk"
export PATH="$JAVA_HOME/bin:$PATH:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools"
EOF
source ~/.zshrc
```

## 2. 安装项目依赖

在项目根目录执行：

```bash
cd /Users/rockygao/Documents/agent_switch_for_zf
npm install
```

验证前端：

```bash
npm run typecheck
npm run build
```

## 3. 同步 Web 资源到 Android

当前项目已有 `android/` 目录，因此通常不需要再执行 `npm run android:init`。

执行：

```bash
npm run android:sync
```

这个命令会：

1. 运行 `npm run build`。
2. 把 `dist/` 同步到 Android 工程。
3. 同步 Capacitor 配置。

如果 `npm run android:sync` 失败，先不要删除 `android/`，优先看报错。常见原因是 Android 工程不是标准 Capacitor 工程，见第 5 节。

## 4. 构建 Debug APK

### 方式 A：用 Android Studio 构建（推荐）

1. 打开 Android Studio。
2. 选择 `Open`。
3. 打开项目的 `android/` 目录：

```txt
/Users/rockygao/Documents/agent_switch_for_zf/android
```

4. 等待 Gradle Sync。
5. 如果 Android Studio 提示使用内置 JDK，选择 JDK 17。
6. 菜单选择：

```txt
Build -> Build Bundle(s) / APK(s) -> Build APK(s)
```

输出通常在：

```txt
android/app/build/outputs/apk/debug/app-debug.apk
```

### 方式 B：命令行构建

当前仓库没有 `android/gradlew`，所以不能直接执行 `./gradlew`。

如果你已经安装了系统 Gradle：

```bash
cd android
gradle assembleDebug
```

如果没有系统 Gradle，建议先用 Android Studio 打开工程，让它完成 Gradle 配置。

也可以在 `android/` 目录生成 Gradle Wrapper：

```bash
cd android
gradle wrapper --gradle-version 8.2
chmod +x gradlew
./gradlew assembleDebug
```

注意：生成 wrapper 需要你本机先有 `gradle` 命令。没有的话用 Android Studio 更省事。

## 5. 如果 Android 工程同步或构建失败

当前仓库里的 Android 工程不是完整标准 Capacitor 生成物，风险点包括：

- `android/settings.gradle` 当前只包含 `include ':app'`。
- `android/app/build.gradle` 里有：

```groovy
implementation project(':capacitor-android')
```

但 `settings.gradle` 未看到 `include ':capacitor-android'`。

如果 Gradle 报找不到 `:capacitor-android`，有两种修复方式。

### 方式 A：重新生成标准 Capacitor Android 工程

这是最干净的方式，但执行前请先备份自定义原生文件。

备份当前自定义文件：

```bash
mkdir -p android-custom/app/src/main/java/com/agentswitch/app
mkdir -p android-custom/app/src/main/res/xml
mkdir -p android-custom/app/src/main/res/values

cp android/app/src/main/AndroidManifest.xml android-custom/AndroidManifest.xml
cp android/app/src/main/java/com/agentswitch/app/*.kt android-custom/app/src/main/java/com/agentswitch/app/
cp android/app/src/main/res/xml/*.xml android-custom/app/src/main/res/xml/
cp android/app/src/main/res/values/strings.xml android-custom/app/src/main/res/values/
```

然后重新生成：

```bash
rm -rf android
npm run android:init
```

覆盖自定义文件：

```bash
bash scripts/android-overlay.sh
```

同步并构建：

```bash
npm run android:sync
npm run android:build
```

### 方式 B：修当前 Android 工程

如果不想删 Android 工程，需要让它像标准 Capacitor 工程一样 include Capacitor Android 模块。通常标准工程会包含 Capacitor 生成的 settings 片段。

建议优先用：

```bash
npx cap sync android
```

让 Capacitor 尝试修复/生成必要配置。

如果仍失败，再考虑重新生成标准工程。

## 6. 安装到手机

Debug APK 输出位置：

```txt
android/app/build/outputs/apk/debug/app-debug.apk
```

USB 安装：

```bash
adb devices
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

如果手机提示未授权：

1. 打开手机开发者选项。
2. 开启 USB 调试。
3. 重新插拔数据线。
4. 在手机上确认 RSA 指纹授权。

也可以用局域网 HTTP 下载：

```bash
cd android/app/build/outputs/apk/debug
python3 -m http.server 8888
```

然后手机浏览器访问：

```txt
http://<电脑局域网IP>:8888/app-debug.apk
```

## 7. Release APK

Debug APK 适合自己测试。正式分发应使用 release 签名。

生成 keystore：

```bash
keytool -genkey -v \
  -keystore ~/agent-switch-release.keystore \
  -alias agent-switch \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

创建 `android/keystore.properties`：

```properties
storeFile=/Users/你的用户名/agent-switch-release.keystore
storePassword=你的密码
keyAlias=agent-switch
keyPassword=你的密码
```

然后在 `android/app/build.gradle` 中添加签名配置后执行：

```bash
cd android
./gradlew assembleRelease
```

如果还没有 `gradlew`，请先按第 4 节方式 B 生成 wrapper，或使用 Android Studio 构建 release。

## 8. 常见错误

### `Unable to locate a Java Runtime`

说明 shell 没找到 JDK。不要用：

```bash
export JAVA_HOME=$(/usr/libexec/java_home -v 17)
```

除非你已经把 Homebrew JDK 注册给 macOS。

直接使用 Homebrew 路径：

```bash
export JAVA_HOME="/usr/local/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home"
export PATH="$JAVA_HOME/bin:$PATH"
```

或 Apple Silicon：

```bash
export JAVA_HOME="/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home"
export PATH="$JAVA_HOME/bin:$PATH"
```

### `zsh: no such file or directory: platform-tools:...`

说明你把 PATH 那行复制断了。必须完整写成：

```bash
export PATH="$JAVA_HOME/bin:$PATH:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools"
```

不要单独执行 `platform-tools:...`。

### `./gradlew: no such file or directory`

说明当前 Android 工程没有 Gradle Wrapper。

可选：

- 用 Android Studio 构建。
- 安装系统 Gradle 后执行 `gradle assembleDebug`。
- 在 `android/` 目录执行 `gradle wrapper --gradle-version 8.2` 后再用 `./gradlew`。

### `Project with path ':capacitor-android' could not be found`

说明 Android 工程不是完整标准 Capacitor 工程。

优先执行：

```bash
npx cap sync android
```

如果仍失败，按第 5 节重新生成 Android 工程。

### 手机提示「应用未安装」

- 先卸载旧版本再装。
- 确认手机 Android 版本 ≥ 6.0。
- 确认 APK 没传输损坏。
- Debug 和 Release 签名不同，覆盖安装可能失败。

## 9. 当前推荐最短路径

如果你只是想尽快打一个可安装 APK：

```bash
cd /Users/rockygao/Documents/agent_switch_for_zf

export JAVA_HOME="/usr/local/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home"
export ANDROID_HOME="$HOME/Library/Android/sdk"
export PATH="$JAVA_HOME/bin:$PATH:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools"

npm install
npm run typecheck
npm run build
npm run android:sync
```

然后用 Android Studio 打开：

```txt
/Users/rockygao/Documents/agent_switch_for_zf/android
```

执行：

```txt
Build -> Build APK(s)
```

这是当前项目状态下最少踩坑的方式。

