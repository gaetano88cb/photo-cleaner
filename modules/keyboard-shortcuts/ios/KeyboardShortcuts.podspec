Pod::Spec.new do |s|
  s.name           = 'KeyboardShortcuts'
  s.version        = '1.0.0'
  s.summary        = 'Hardware keyboard shortcuts for Photo Cleaner'
  s.description    = 'Turns arrow keys and Cmd+Z into swipe actions (Mac, iPad, iPhone with a keyboard).'
  s.author         = ''
  s.homepage       = 'https://github.com/gaetano88cb/photo-cleaner'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = '**/*.swift'
end
