require 'json'

package = JSON.parse(File.read(File.join(__dir__, '..', 'package.json')))

Pod::Spec.new do |s|
  s.name           = 'AlarmKitModule'
  s.version        = package['version']
  s.summary        = package['description']
  s.authors        = 'Fajr App'
  s.homepage       = 'https://github.com/fajr-app'
  s.license        = { :type => 'MIT' }
  s.platforms      = { :ios => '16.0' }
  s.source         = { :path => '.' }
  s.source_files   = '**/*.swift'
  s.dependency     'ExpoModulesCore'
end
