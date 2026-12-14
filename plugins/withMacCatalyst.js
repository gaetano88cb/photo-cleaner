// Expo config plugin: builds the iOS app as a Mac Catalyst app too.
//
// Off by default, so the iPhone build stays exactly as it was. Turn it on at
// prebuild time:
//
//   MAC_CATALYST=1 npx expo prebuild -p ios --clean
//
// Experimental: Expo does not officially support Mac Catalyst.
const {
  withInfoPlist,
  withPodfile,
  withPodfileProperties,
  withXcodeProject,
} = require('expo/config-plugins');
const { mergeContents } = require('@expo/config-plugins/build/utils/generateCode');

function isEnabled() {
  return process.env.MAC_CATALYST === '1';
}

// App target: allow the Mac Catalyst destination ("My Mac (Mac Catalyst)").
function withCatalystBuildSettings(config) {
  return withXcodeProject(config, (cfg) => {
    const project = cfg.modResults;
    const configs = project.pbxXCBuildConfigurationSection();
    for (const key of Object.keys(configs)) {
      const settings = configs[key].buildSettings;
      // Only the app target has an Info.plist path; skip project-level configs.
      if (!settings || !settings.INFOPLIST_FILE) continue;
      settings.SUPPORTS_MACCATALYST = 'YES';
      // Catalyst means a real Mac app, not "Designed for iPhone".
      settings.SUPPORTS_MAC_DESIGNED_FOR_IPHONE_IPAD = 'NO';
      // Catalyst builds on the iPad idiom, so the Mac build needs family 2.
      // The iPhone build keeps family 1 only.
      settings['"TARGETED_DEVICE_FAMILY[sdk=macosx*]"'] = '"2"';
      // Ad-hoc signing ("Sign to Run Locally"): enough to run on this Mac,
      // no Apple team or provisioning profile needed.
      settings['"CODE_SIGN_IDENTITY[sdk=macosx*]"'] = '"-"';
      settings['"CODE_SIGN_STYLE[sdk=macosx*]"'] = 'Manual';
      settings['"PROVISIONING_PROFILE_SPECIFIER[sdk=macosx*]"'] = '""';
    }
    return cfg;
  });
}

function withCatalystInfoPlist(config) {
  return withInfoPlist(config, (cfg) => {
    cfg.modResults.LSApplicationCategoryType = 'public.app-category.photography';
    return cfg;
  });
}

// The prebuilt React Native and Expo binaries may not ship a Mac Catalyst
// slice, so build them from source (slower first build, but it links).
function withSourceBuilds(config) {
  return withPodfileProperties(config, (cfg) => {
    cfg.modResults['ios.buildReactNativeFromSource'] = 'true';
    cfg.modResults.EXPO_USE_PRECOMPILED_MODULES = 'false';
    return cfg;
  });
}

// For Catalyst, Xcode derives each target's macOS version from its iOS
// deployment target. React Native pods declare iOS 15.1, which Xcode 27 maps
// to macOS 10.15 and then rejects (minimum 12.0). Raising every pod to the
// app's own iOS target (16.4) fixes it, and changes nothing for the iPhone
// build, which already requires 16.4.
const POD_SNIPPET = `    # Mac Catalyst: let every pod build for the Mac destination too.
    catalyst_ios_target = podfile_properties['ios.deploymentTarget'] || '16.4'
    installer.pods_project.targets.each do |target|
      target.build_configurations.each do |build_config|
        build_config.build_settings['SUPPORTS_MACCATALYST'] = 'YES'
        current = build_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET']
        if current.nil? || !Gem::Version.correct?(current) || Gem::Version.new(current) < Gem::Version.new(catalyst_ios_target)
          build_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = catalyst_ios_target
        end
      end
    end`;

function withCatalystPodfile(config) {
  return withPodfile(config, (cfg) => {
    let contents = cfg.modResults.contents;
    // React Native's own Catalyst fixes (bundle signing, Swift search paths).
    contents = contents.replace(':mac_catalyst_enabled => false', ':mac_catalyst_enabled => true');
    contents = mergeContents({
      tag: 'with-mac-catalyst',
      src: contents,
      newSrc: POD_SNIPPET,
      // Right after react_native_post_install(...), so it can't undo these.
      anchor: /^ {4}\)$/,
      offset: 1,
      comment: '#',
    }).contents;
    cfg.modResults.contents = contents;
    return cfg;
  });
}

module.exports = function withMacCatalyst(config) {
  if (!isEnabled()) return config;
  config = withCatalystBuildSettings(config);
  config = withCatalystInfoPlist(config);
  config = withSourceBuilds(config);
  config = withCatalystPodfile(config);
  return config;
};
