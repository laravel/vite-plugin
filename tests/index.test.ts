import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import fs from 'fs'
import { resolveConfig } from 'vite'
import laravel from '../src'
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
                'routes/'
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

    it('resolves the server host from the APP_URL without the port', () => {
        const certificate = path.join(__dirname, '__data__', 'dummy.ts')
        fs.writeFileSync(path.join(__dirname, '.env'), `APP_URL=https://example.test:8000\nVITE_DEV_SERVER_KEY=${certificate}\nVITE_DEV_SERVER_CERT=${certificate}`)

        const plugin = laravel({
            input: 'resources/js/app.js',
            detectTls: false,
        })[0]
        const config = plugin.config({ envDir: __dirname }, { command: 'serve', mode: 'development' })

        expect(config.server.host).toBe('example.test')
        expect(config.server.ws.host).toBe('example.test')

        fs.rmSync(path.join(__dirname, '.env'))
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

describe('secure dev server', () => {
    const certificatePath = path.resolve(__dirname, '__data__/dummy.ts')

    beforeEach(() => {
        process.env.APP_URL = 'https://example.test'
        process.env.VITE_DEV_SERVER_KEY = certificatePath
        process.env.VITE_DEV_SERVER_CERT = certificatePath
    })

    afterEach(() => {
        delete process.env.APP_URL
        delete process.env.VITE_DEV_SERVER_KEY
        delete process.env.VITE_DEV_SERVER_CERT
        vi.restoreAllMocks()
    })

    it('configures the websocket host via server.ws', () => {
        const plugin = laravel({ input: 'resources/js/app.js', detectTls: false })[0]

        const config = plugin.config({}, { command: 'serve', mode: 'development' })

        expect(config.server.host).toBe('example.test')
        expect(config.server.ws).toEqual({ host: 'example.test' })
        expect(config.server.hmr).toBeUndefined()
    })

    it('respects a users websocket host', () => {
        const plugin = laravel({ input: 'resources/js/app.js', detectTls: false })[0]

        const wsConfig = plugin.config({ server: { ws: { host: 'ws.example.test' } } }, { command: 'serve', mode: 'development' })
        expect(wsConfig.server.ws).toEqual({ host: 'ws.example.test' })

        const hmrConfig = plugin.config({ server: { hmr: { host: 'hmr.example.test' } } }, { command: 'serve', mode: 'development' })
        expect(hmrConfig.server.ws).toEqual({ host: 'hmr.example.test' })
        expect(hmrConfig.server.hmr).toBeUndefined()
    })

    it('does not re-enable a disabled websocket server', () => {
        const plugin = laravel({ input: 'resources/js/app.js', detectTls: false })[0]

        expect(plugin.config({ server: { ws: false } }, { command: 'serve', mode: 'development' }).server.ws).toBeUndefined()
        expect(plugin.config({ server: { hmr: false } }, { command: 'serve', mode: 'development' }).server.ws).toBeUndefined()
    })

    it('does not trigger the server.hmr deprecation warning', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

        // Full reload adds `server.watch` before this plugin runs, so Vite
        // merges our server options through its `server.hmr` compatibility layer.
        const config = await resolveConfig({
            configFile: false,
            logLevel: 'silent',
            plugins: [laravel({ input: 'resources/js/app.js', refresh: true, detectTls: false })],
        }, 'serve', 'development')

        expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('server.hmr'))
        expect(config.server.ws).toMatchObject({ host: 'example.test' })
    })

    it('keeps the detected websocket host when the user configures the server', async () => {
        const config = await resolveConfig({
            configFile: false,
            logLevel: 'silent',
            server: { host: '0.0.0.0' },
            plugins: [laravel({ input: 'resources/js/app.js', refresh: true, detectTls: false })],
        }, 'serve', 'development')

        expect(config.server.host).toBe('0.0.0.0')
        expect(config.server.ws).toMatchObject({ host: 'example.test' })
    })

    it('keeps the detected host for the hot file when the websocket server is disabled', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

        const config = await resolveConfig({
            configFile: false,
            logLevel: 'silent',
            server: { host: '0.0.0.0', ws: false },
            plugins: [laravel({ input: 'resources/js/app.js', refresh: true, detectTls: false })],
        }, 'serve', 'development')

        expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('server.hmr'))
        expect(config.server.ws).toBe(false)
        expect(config.server.hmr).toMatchObject({ host: 'example.test' })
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
