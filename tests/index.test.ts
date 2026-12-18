import { afterEach, describe, expect, it, vi } from 'vitest'
import fs from 'fs'
import laravel, { defaultIgnorePathsWhenWatching } from '../src'
import { resolvePageComponent } from '../src/inertia-helpers';
import path from 'path';

vi.mock('fs', async () => {
    const actual = await vi.importActual<typeof import('fs')>('fs')

    return {
        default: {
            ...actual,
            existsSync: (path: string) => [
                'app/Livewire/',
                'app/View/Components/',
                'resources/views/',
                'lang/',
                'routes/',
                '.phpunit.cache/',
                'bootstrap/',
                'database/',
                'public/storage/',
                'storage/',
                'tests/',
                'vendor/',
                'my-ignored-dir/'
            ].includes(path) || actual.existsSync(path)
        }
    }
})

describe('laravel-vite-plugin', () => {
    afterEach(() => {
        vi.clearAllMocks()
        vi.unstubAllEnvs()
    })

    it('handles missing configuration', () => {
        /* eslint-disable-next-line @typescript-eslint/ban-ts-comment */
        /* @ts-ignore */
        expect(() => laravel())
            .toThrowError('laravel-vite-plugin: missing configuration.');

        /* eslint-disable-next-line @typescript-eslint/ban-ts-comment */
        /* @ts-ignore */
        expect(() => laravel({}))
            .toThrowError('laravel-vite-plugin: missing configuration for "input".');
    })

    it('accepts a single input', () => {
        const plugin = laravel('resources/js/app.ts')[0]

        const config = plugin.config({}, { command: 'build', mode: 'production' })
        expect(config.build.rolldownOptions.input).toBe('resources/js/app.ts')

        const ssrConfig = plugin.config({ build: { ssr: true } }, { command: 'build', mode: 'production' })
        expect(ssrConfig.build.rolldownOptions.input).toBe('resources/js/app.ts')
    })

    it('accepts an array of inputs', () => {
        const plugin = laravel([
            'resources/js/app.ts',
            'resources/js/other.js',
        ])[0]

        const config = plugin.config({}, { command: 'build', mode: 'production' })
        expect(config.build.rolldownOptions.input).toEqual(['resources/js/app.ts', 'resources/js/other.js'])

        const ssrConfig = plugin.config({ build: { ssr: true } }, { command: 'build', mode: 'production' })
        expect(ssrConfig.build.rolldownOptions.input).toEqual(['resources/js/app.ts', 'resources/js/other.js'])
    })

    it('accepts a full configuration', () => {
        const plugin = laravel({
            input: 'resources/js/app.ts',
            publicDirectory: 'other-public',
            buildDirectory: 'other-build',
            ssr: 'resources/js/ssr.ts',
            ssrOutputDirectory: 'other-ssr-output',
        })[0]

        const config = plugin.config({}, { command: 'build', mode: 'production' })
        expect(config.base).toBe('/other-build/')
        expect(config.build.manifest).toBe('manifest.json')
        expect(config.build.outDir).toBe('other-public/other-build')
        expect(config.build.rolldownOptions.input).toBe('resources/js/app.ts')

        const ssrConfig = plugin.config({ build: { ssr: true } }, { command: 'build', mode: 'production' })
        expect(ssrConfig.base).toBe('/other-build/')
        expect(ssrConfig.build.manifest).toBe(false)
        expect(ssrConfig.build.outDir).toBe('other-ssr-output')
        expect(ssrConfig.build.rolldownOptions.input).toBe('resources/js/ssr.ts')
    })

    it('accepts a single input within a full configuration', () => {
        const plugin = laravel({
            input: 'resources/js/app.ts',
            ssr: 'resources/js/ssr.ts',
        })[0]

        const config = plugin.config({}, { command: 'build', mode: 'production' })
        expect(config.build.rolldownOptions.input).toBe('resources/js/app.ts')

        const ssrConfig = plugin.config({ build: { ssr: true } }, { command: 'build', mode: 'production' })
        expect(ssrConfig.build.rolldownOptions.input).toBe('resources/js/ssr.ts')
    })

    it('accepts an array of inputs within a full configuration', () => {
        const plugin = laravel({
            input: ['resources/js/app.ts', 'resources/js/other.js'],
            ssr: ['resources/js/ssr.ts', 'resources/js/other.js'],
        })[0]

        const config = plugin.config({}, { command: 'build', mode: 'production' })
        expect(config.build.rolldownOptions.input).toEqual(['resources/js/app.ts', 'resources/js/other.js'])

        const ssrConfig = plugin.config({ build: { ssr: true } }, { command: 'build', mode: 'production' })
        expect(ssrConfig.build.rolldownOptions.input).toEqual(['resources/js/ssr.ts', 'resources/js/other.js'])
    })

    it('accepts an input object within a full configuration', () => {
        const plugin = laravel({
            input: { app: 'resources/js/entrypoint-browser.js' },
            ssr: { ssr: 'resources/js/entrypoint-ssr.js' },
        })[0]

        const config = plugin.config({}, { command: 'build', mode: 'production' })
        expect(config.build.rolldownOptions.input).toEqual({ app: 'resources/js/entrypoint-browser.js' })

        const ssrConfig = plugin.config({ build: { ssr: true } }, { command: 'build', mode: 'production' })
        expect(ssrConfig.build.rolldownOptions.input).toEqual({ ssr: 'resources/js/entrypoint-ssr.js' })
    })

    it('respects the users build.manifest config option', () => {
        const plugin = laravel({
            input: 'resources/js/app.js',
        })[0]

        const userConfig = { build: { manifest: 'my-custom-manifest.json' }}

        const config = plugin.config(userConfig, { command: 'build', mode: 'production' })

        expect(config.build.manifest).toBe('my-custom-manifest.json')
    })

    it('has a default manifest path', () => {
        const plugin = laravel({
            input: 'resources/js/app.js',
        })[0]

        const userConfig = {}

        const config = plugin.config(userConfig, { command: 'build', mode: 'production' })

        expect(config.build.manifest).toBe('manifest.json')
    })

    it('respects users base config option', () => {
        const plugin = laravel({
            input: 'resources/js/app.ts',
        })[0]

        const userConfig = { base: '/foo/' }

        const config = plugin.config(userConfig, { command: 'build', mode: 'production' })

        expect(config.base).toBe('/foo/')
    })

    it('accepts a partial configuration', () => {
        const plugin = laravel({
            input: 'resources/js/app.js',
            ssr: 'resources/js/ssr.js',
        })[0]

        const config = plugin.config({}, { command: 'build', mode: 'production' })
        expect(config.base).toBe('/build/')
        expect(config.build.manifest).toBe('manifest.json')
        expect(config.build.outDir).toBe('public/build')
        expect(config.build.rolldownOptions.input).toBe('resources/js/app.js')

        const ssrConfig = plugin.config({ build: { ssr: true } }, { command: 'build', mode: 'production' })
        expect(ssrConfig.base).toBe('/build/')
        expect(ssrConfig.build.manifest).toBe(false)
        expect(ssrConfig.build.outDir).toBe('bootstrap/ssr')
        expect(ssrConfig.build.rolldownOptions.input).toBe('resources/js/ssr.js')
    })

    it('uses the default entry point when ssr entry point is not provided', () => {
        // This is support users who may want a dedicated Vite config for SSR.
        const plugin = laravel('resources/js/ssr.js')[0]

        const ssrConfig = plugin.config({ build: { ssr: true } }, { command: 'build', mode: 'production' })
        expect(ssrConfig.build.rolldownOptions.input).toBe('resources/js/ssr.js')
    })

    it('prefixes the base with ASSET_URL in production mode', () => {
        process.env.ASSET_URL = 'http://example.com'
        const plugin = laravel('resources/js/app.js')[0]

        const devConfig = plugin.config({}, { command: 'serve', mode: 'development' })
        expect(devConfig.base).toBe('')

        const prodConfig = plugin.config({}, { command: 'build', mode: 'production' })
        expect(prodConfig.base).toBe('http://example.com/build/')

        delete process.env.ASSET_URL
    })

    it('prevents setting an empty publicDirectory', () => {
        expect(() => laravel({ input: 'resources/js/app.js', publicDirectory: '' })[0])
            .toThrowError('publicDirectory must be a subdirectory');
    })

    it('prevents setting an empty buildDirectory', () => {
        expect(() => laravel({ input: 'resources/js/app.js', buildDirectory: '' })[0])
            .toThrowError('buildDirectory must be a subdirectory');
    })

    it('handles surrounding slashes on directories', () => {
        const plugin = laravel({
            input: 'resources/js/app.js',
            publicDirectory: '/public/test/',
            buildDirectory: '/build/test/',
            ssrOutputDirectory: '/ssr-output/test/',
        })[0]

        const config = plugin.config({}, { command: 'build', mode: 'production' })
        expect(config.base).toBe('/build/test/')
        expect(config.build.outDir).toBe('public/test/build/test')

        const ssrConfig = plugin.config({ build: { ssr: true } }, { command: 'build', mode: 'production' })
        expect(ssrConfig.build.outDir).toBe('ssr-output/test')
    })

    it('provides an @ alias by default', () => {
        const plugin = laravel('resources/js/app.js')[0]

        const config = plugin.config({}, { command: 'build', mode: 'development' })

        expect(config.resolve.alias['@']).toBe('/resources/js')
    })

    it('respects a users existing @ alias', () => {
        const plugin = laravel('resources/js/app.js')[0]

        const config = plugin.config({
            resolve: {
                alias: {
                    '@': '/somewhere/else'
                }
            }
        }, { command: 'build', mode: 'development' })

        expect(config.resolve.alias['@']).toBe('/somewhere/else')
    })

    it('appends an Alias object when using an alias array', () => {
        const plugin = laravel('resources/js/app.js')[0]

        const config = plugin.config({
            resolve: {
                alias: [
                    { find: '@', replacement: '/something/else' }
                ],
            }
        }, { command: 'build', mode: 'development' })

        expect(config.resolve.alias).toEqual([
            { find: '@', replacement: '/something/else' },
            { find: '@', replacement: '/resources/js' },
        ])
    })

    it('configures the Vite server when inside a Sail container', () => {
        process.env.LARAVEL_SAIL = '1'
        const plugin = laravel('resources/js/app.js')[0]

        const config = plugin.config({}, { command: 'serve', mode: 'development' })
        expect(config.server.host).toBe('0.0.0.0')
        expect(config.server.port).toBe(5173)
        expect(config.server.strictPort).toBe(true)

        delete process.env.LARAVEL_SAIL
    })

    it('allows the Vite port to be configured when inside a Sail container', () => {
        process.env.LARAVEL_SAIL = '1'
        process.env.VITE_PORT = '1234'
        const plugin = laravel('resources/js/app.js')[0]

        const config = plugin.config({}, { command: 'serve', mode: 'development' })
        expect(config.server.host).toBe('0.0.0.0')
        expect(config.server.port).toBe(1234)
        expect(config.server.strictPort).toBe(true)

        delete process.env.LARAVEL_SAIL
        delete process.env.VITE_PORT
    })

    it('allows the server configuration to be overridden inside a Sail container', () => {
        process.env.LARAVEL_SAIL = '1'
        const plugin = laravel('resources/js/app.js')[0]

        const config = plugin.config({
            server: {
                host: 'example.com',
                port: 1234,
                strictPort: false,
            }
        }, { command: 'serve', mode: 'development' })
        expect(config.server.host).toBe('example.com')
        expect(config.server.port).toBe(1234)
        expect(config.server.strictPort).toBe(false)

        delete process.env.LARAVEL_SAIL
    })

    it('prevents the Vite dev server from running in CI environments', () => {
        vi.stubEnv('CI', 'true')
        vi.stubEnv('VITEST', undefined)
        vi.stubEnv('LARAVEL_BYPASS_ENV_CHECK', undefined)
        const plugin = laravel('resources/js/app.js')[0]

        expect(() => plugin.config({}, { command: 'serve', mode: 'development' })).toThrowError('You should not run the Vite HMR server in CI environments.')
    })

    it('allows Vitest to load the config in CI environments', () => {
        vi.stubEnv('CI', 'true')
        vi.stubEnv('LARAVEL_BYPASS_ENV_CHECK', undefined)
        const plugin = laravel('resources/js/app.js')[0]

        expect(() => plugin.config({}, { command: 'serve', mode: 'test' })).not.toThrow()
    })

    it('prevents the Inertia helpers from being externalized', () => {
        /* eslint-disable @typescript-eslint/ban-ts-comment */
        const plugin = laravel('resources/js/app.js')[0]

        const noSsrConfig = plugin.config({ build: { ssr: true } }, { command: 'build', mode: 'production' })
        /* @ts-ignore */
        expect(noSsrConfig.ssr.noExternal).toEqual(['laravel-vite-plugin'])

        /* @ts-ignore */
        const nothingExternalConfig = plugin.config({ ssr: { noExternal: true }, build: { ssr: true } }, { command: 'build', mode: 'production' })
        /* @ts-ignore */
        expect(nothingExternalConfig.ssr.noExternal).toBe(true)

        /* @ts-ignore */
        const arrayNoExternalConfig = plugin.config({ ssr: { noExternal: ['foo'] }, build: { ssr: true } }, { command: 'build', mode: 'production' })
        /* @ts-ignore */
        expect(arrayNoExternalConfig.ssr.noExternal).toEqual(['foo', 'laravel-vite-plugin'])

        /* @ts-ignore */
        const stringNoExternalConfig = plugin.config({ ssr: { noExternal: 'foo' }, build: { ssr: true } }, { command: 'build', mode: 'production' })
        /* @ts-ignore */
        expect(stringNoExternalConfig.ssr.noExternal).toEqual(['foo', 'laravel-vite-plugin'])
    })

    it('does not configure full reload when configuration it not an object', () => {
        const plugins = laravel('resources/js/app.js')

        expect(plugins.length).toBe(1)
    })

    it('does not configure full reload when refresh is not present', () => {
        const plugins = laravel({
            input: 'resources/js/app.js',
        })

        expect(plugins.length).toBe(1)
    })

    it('does not configure full reload when refresh is set to undefined', () => {
        const plugins = laravel({
            input: 'resources/js/app.js',
            refresh: undefined,
        })
        expect(plugins.length).toBe(1)
    })

    it('does not configure full reload when refresh is false', () => {
        const plugins = laravel({
            input: 'resources/js/app.js',
            refresh: false,
        })

        expect(plugins.length).toBe(1)
    })

    it('configures full reload with routes and views when refresh is true', () => {
        const plugins = laravel({
            input: 'resources/js/app.js',
            refresh: true,
        })

        expect(plugins.length).toBe(2)
        /** @ts-ignore */
        expect(plugins[1].__laravel_plugin_config).toEqual({
            paths: [
                'app/Livewire/**',
                'app/View/Components/**',
                'lang/**',
                'resources/views/**',
                'routes/**',
            ],
        })
    })

    it('configures full reload when refresh is a single path', () => {
        const plugins = laravel({
            input: 'resources/js/app.js',
            refresh: 'path/to/watch/**',
        })

        expect(plugins.length).toBe(2)
        /** @ts-ignore */
        expect(plugins[1].__laravel_plugin_config).toEqual({
            paths: ['path/to/watch/**'],
        })
    })

    it('configures full reload when refresh is an array of paths', () => {
        const plugins = laravel({
            input: 'resources/js/app.js',
            refresh: ['path/to/watch/**', 'another/to/watch/**'],
        })

        expect(plugins.length).toBe(2)
        /** @ts-ignore */
        expect(plugins[1].__laravel_plugin_config).toEqual({
            paths: ['path/to/watch/**', 'another/to/watch/**'],
        })
    })

    it('configures full reload when refresh is a complete configuration to proxy', () => {
        const plugins = laravel({
            input: 'resources/js/app.js',
            refresh: {
                paths: ['path/to/watch/**', 'another/to/watch/**'],
                config: { delay: 987 }
            },
        })

        expect(plugins.length).toBe(2)
        /** @ts-ignore */
        expect(plugins[1].__laravel_plugin_config).toEqual({
            paths: ['path/to/watch/**', 'another/to/watch/**'],
            config: { delay: 987 }
        })
    })

    it('configures full reload when refresh is an array of complete configurations to proxy', () => {
        const plugins = laravel({
            input: 'resources/js/app.js',
            refresh: [
                {
                    paths: ['path/to/watch/**'],
                    config: { delay: 987 }
                },
                {
                    paths: ['another/to/watch/**'],
                    config: { delay: 123 }
                },
            ],
        })

        expect(plugins.length).toBe(3)
        /** @ts-ignore */
        expect(plugins[1].__laravel_plugin_config).toEqual({
            paths: ['path/to/watch/**'],
            config: { delay: 987 }
        })
        /** @ts-ignore */
        expect(plugins[2].__laravel_plugin_config).toEqual({
            paths: ['another/to/watch/**'],
            config: { delay: 123 }
        })
    })

    it('configures default cors.origin values', () => {
        const test = (pattern: RegExp|string, value: string) => pattern instanceof RegExp ? pattern.test(value) : pattern === value
        fs.writeFileSync(path.join(__dirname, '.env'), 'APP_URL=http://example.com')

        const plugins = laravel({
            input: 'resources/js/app.js',
        })
        const resolvedConfig = plugins[0].config({ envDir: __dirname }, {
            mode: '',
            command: 'serve'
        })

        // Allowed origins...
        expect([
            // localhost
            'http://localhost',
            'https://localhost',
            'http://localhost:8080',
            'https://localhost:8080',
            // 127.0.0.1
            'http://127.0.0.1',
            'https://127.0.0.1',
            'http://127.0.0.1:8000',
            'https://127.0.0.1:8000',
            // *.test
            'http://laravel.test',
            'https://laravel.test',
            'http://laravel.test:8000',
            'https://laravel.test:8000',
            'http://my-app.test',
            'https://my-app.test',
            'http://my-app.test:8000',
            'https://my-app.test:8000',
            'https://my-app.test:8',
            // APP_URL
            'http://example.com',
            'https://subdomain.my-app.test',
        ].every((url) => resolvedConfig.server.cors.origin.some((regex) => test(regex, url)))).toBe(true)
        // Disallowed origins...
        expect([
            'http://laravel.com',
            'https://laravel.com',
            'http://laravel.com:8000',
            'https://laravel.com:8000',
            'http://128.0.0.1',
            'https://128.0.0.1',
            'http://128.0.0.1:8000',
            'https://128.0.0.1:8000',
            'https://example.com',
            'http://example.com:8000',
            'https://example.com:8000',
            'http://exampletest',
            'http://example.test:',
        ].every((url) => resolvedConfig.server.cors.origin.some((regex) => test(regex, url)))).toBe(false)

        fs.rmSync(path.join(__dirname, '.env'))
    })

    it("respects the user's server.cors config", () => {
        const plugins = laravel({
            input: 'resources/js/app.js',
        })
        const resolvedConfig = plugins[0].config({
            envDir: __dirname,
            server: {
                cors: true,
            }
        }, {
            mode: '',
            command: 'serve'
        })

        expect(resolvedConfig.server.cors).toBe(true)
    })

    it('ignores Laravel paths in the dev server watcher by default', () => {
        const plugin = laravel('resources/js/app.ts')[0]

        const config = plugin.config({}, { command: 'serve', mode: 'development' })
        const ignored = config.server.watch.ignored as (file: string) => boolean
        const root = process.cwd()

        expect(typeof ignored).toBe('function')
        expect(ignored(path.join(root, 'vendor', 'laravel', 'framework', 'foo.php'))).toBe(true)
        expect(ignored(path.join(root, 'storage', 'framework', 'views', 'cache.php'))).toBe(true)
        expect(ignored(path.join(root, 'bootstrap', 'app.php'))).toBe(true)
        expect(ignored(path.join(root, 'database', 'migrations', '2024.php'))).toBe(true)
        expect(ignored(path.join(root, 'tests', 'Feature', 'ExampleTest.php'))).toBe(true)
        expect(ignored(path.join(root, '.phpunit.cache', 'test-results'))).toBe(true)

        // The public/storage symlink resolves into the ignored storage directory,
        // but the watcher follows symlinks and reports the symlinked path.
        expect(ignored(path.join(root, 'public', 'storage', 'upload.jpg'))).toBe(true)

        // public/vendor must remain watched — `/vendor/**` style globs would misfire here.
        expect(ignored(path.join(root, 'public', 'vendor', 'asset.js'))).toBe(false)
        expect(ignored(path.join(root, 'resources', 'views', 'welcome.blade.php'))).toBe(false)
        expect(ignored(path.join(root, 'storagerelated', 'foo.php'))).toBe(false)
    })

    it('does not set the watch ignored matcher during build', () => {
        const plugin = laravel('resources/js/app.ts')[0]

        const config = plugin.config({}, { command: 'build', mode: 'production' })

        expect(config.server?.watch).toBeUndefined()
    })

    it("respects the user's server.watch.ignored config", () => {
        const plugin = laravel('resources/js/app.ts')[0]

        const userIgnored = ['**/my-custom-dir/**']
        const config = plugin.config({
            server: { watch: { ignored: userIgnored } },
        }, { command: 'serve', mode: 'development' })

        expect(config.server.watch?.ignored).toBe(userIgnored)
    })

    it('does not re-enable the watcher when the user has disabled it', () => {
        const plugin = laravel('resources/js/app.ts')[0]

        const config = plugin.config({
            server: { watch: null },
        }, { command: 'serve', mode: 'development' })

        expect(config.server?.watch).toBeUndefined()
    })

    it('ignores Laravel paths when refresh is enabled', () => {
        const plugin = laravel({
            input: 'resources/js/app.ts',
            refresh: true,
        })[0]

        const config = plugin.config({}, { command: 'serve', mode: 'development' })
        const ignored = config.server.watch.ignored as (file: string) => boolean
        const root = process.cwd()

        expect(ignored(path.join(root, 'vendor', 'laravel', 'framework', 'foo.php'))).toBe(true)
        expect(ignored(path.join(root, 'storage', 'logs', 'laravel.log'))).toBe(true)
        expect(ignored(path.join(root, 'resources', 'views', 'welcome.blade.php'))).toBe(false)
    })

    it('keeps refresh paths watched even if they overlap ignored paths', () => {
        const plugin = laravel({
            input: 'resources/js/app.ts',
            refresh: ['storage/framework/views/**'],
        })[0]

        const config = plugin.config({}, { command: 'serve', mode: 'development' })
        const ignored = config.server.watch.ignored as (file: string) => boolean
        const root = process.cwd()

        expect(ignored(path.join(root, 'storage', 'framework', 'views', 'cache.php'))).toBe(false)
        // The refresh plugin adds its own glob to the watcher, so both the glob and
        // the directory it resolves to must remain watched.
        expect(ignored(path.join(root, 'storage', 'framework', 'views', '**'))).toBe(false)
        expect(ignored(path.join(root, 'storage', 'framework', 'views'))).toBe(false)
        // The rest of the ignored path is unaffected.
        expect(ignored(path.join(root, 'storage', 'logs', 'laravel.log'))).toBe(true)
        expect(ignored(path.join(root, 'storage', 'framework', 'cache', 'data.php'))).toBe(true)
        // Other defaults remain ignored.
        expect(ignored(path.join(root, 'vendor', 'laravel', 'framework', 'foo.php'))).toBe(true)
    })

    it('replaces the default ignored paths when ignorePathsWhenWatching is configured', () => {
        const plugin = laravel({
            input: 'resources/js/app.ts',
            ignorePathsWhenWatching: ['my-ignored-dir/'],
        })[0]

        const config = plugin.config({}, { command: 'serve', mode: 'development' })
        const ignored = config.server.watch.ignored as (file: string) => boolean
        const root = process.cwd()

        expect(ignored(path.join(root, 'my-ignored-dir', 'foo.php'))).toBe(true)
        // A custom list fully replaces the defaults, rather than merging with them.
        expect(ignored(path.join(root, 'vendor', 'laravel', 'framework', 'foo.php'))).toBe(false)
    })

    it('allows the default ignored paths to be extended via ignorePathsWhenWatching', () => {
        const plugin = laravel({
            input: 'resources/js/app.ts',
            ignorePathsWhenWatching: [...defaultIgnorePathsWhenWatching, 'my-ignored-dir/'],
        })[0]

        const config = plugin.config({}, { command: 'serve', mode: 'development' })
        const ignored = config.server.watch.ignored as (file: string) => boolean
        const root = process.cwd()

        expect(ignored(path.join(root, 'my-ignored-dir', 'foo.php'))).toBe(true)
        expect(ignored(path.join(root, 'vendor', 'laravel', 'framework', 'foo.php'))).toBe(true)
    })

    it('ignores a user-configured path even if it does not exist yet at startup', () => {
        const plugin = laravel({
            input: 'resources/js/app.ts',
            // Not registered in the fs mock, so existsSync would report it as missing.
            ignorePathsWhenWatching: ['not-yet-created-dir/'],
        })[0]

        const config = plugin.config({}, { command: 'serve', mode: 'development' })
        const ignored = config.server.watch.ignored as (file: string) => boolean
        const root = process.cwd()

        expect(ignored(path.join(root, 'not-yet-created-dir', 'foo.php'))).toBe(true)
    })

    it('does not include assets plugin when no assets are configured', () => {
        const plugins = laravel('resources/js/app.ts')

        expect(plugins.find(plugin => plugin.name === 'laravel:assets')).toBeUndefined()
    })

    it('emits assets as static assets when assets is a string', () => {
        const plugins = laravel({
            input: 'resources/js/app.ts',
            assets: 'tests/__data__/*.png',
        })

        const assetsPlugin = plugins.find(plugin => plugin.name === 'laravel:assets')!
        const emitFile = vi.fn()

        assetsPlugin.buildStart!.call({ emitFile })

        expect(emitFile).toHaveBeenCalledWith({ type: 'asset', name: 'dummy.png', originalFileName: expect.stringContaining('dummy.png'), source: expect.any(Buffer) })
    })

    it('emits assets as static assets when assets is an array', () => {
        const plugins = laravel({
            input: 'resources/js/app.ts',
            assets: ['tests/__data__/*.png'],
        })

        const assetsPlugin = plugins.find(plugin => plugin.name === 'laravel:assets')!
        const emitFile = vi.fn()

        assetsPlugin.buildStart!.call({ emitFile })

        expect(emitFile).toHaveBeenCalledWith({ type: 'asset', name: 'dummy.png', originalFileName: expect.stringContaining('dummy.png'), source: expect.any(Buffer) })
    })


})

describe('dev server listening', () => {
    it('does not throw when the server address is null', () => {
        const plugin = laravel('resources/js/app.ts')[0]

        /* @ts-ignore */
        plugin.configResolved({ envDir: null, mode: 'development', command: 'serve', server: {}, base: '/build/' })

        const listeners: Array<() => void> = []
        const server = {
            config: { base: '/build/', server: {}, logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } },
            middlewares: { use: vi.fn() },
            httpServer: {
                once: (event: string, listener: () => void) => {
                    if (event === 'listening') {
                        listeners.push(listener)
                    }
                },
                address: () => null,
            },
        }

        /* @ts-ignore */
        plugin.configureServer(server)

        const writeFileSync = vi.spyOn(fs, 'writeFileSync').mockImplementation(() => {})

        expect(() => listeners.forEach(listener => listener())).not.toThrow()
        expect(writeFileSync).not.toHaveBeenCalled()

        writeFileSync.mockRestore()
    })
})

describe('inertia-helpers', () => {
    const path = './__data__/dummy.ts'
    it('pass glob value to resolvePageComponent', async () => {
        const file = await resolvePageComponent<{ default: string }>(path, import.meta.glob('./__data__/*.ts'))
        expect(file.default).toBe('Dummy File')
    })

    it('pass eagerly globed value to resolvePageComponent', async () => {
        const file = await resolvePageComponent<{ default: string }>(path, import.meta.glob('./__data__/*.ts', { eager: true }))
        expect(file.default).toBe('Dummy File')
    })

    it('accepts array of paths', async () => {
        const file = await resolvePageComponent<{ default: string }>(['missing-page', path], import.meta.glob('./__data__/*.ts', { eager: true }), path)
        expect(file.default).toBe('Dummy File')
    })

    it('throws an error when a page is not found', async () => {
        const callback = () => resolvePageComponent<{ default: string }>('missing-page', import.meta.glob('./__data__/*.ts'))
        await expect(callback).rejects.toThrowError(new Error('Page not found: missing-page'))
    })

    it('throws an error when a page is not found', async () => {
        const callback = () => resolvePageComponent<{ default: string }>(['missing-page-1', 'missing-page-2'], import.meta.glob('./__data__/*.ts'))
        await expect(callback).rejects.toThrowError(new Error('Page not found: missing-page-1,missing-page-2'))
    })
})
