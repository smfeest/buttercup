import { deleteAsync } from 'del';
import gulp from 'gulp';
import cleanCss from 'gulp-clean-css';
import less from 'gulp-less';
import rename from 'gulp-rename';
import webpack from 'webpack';
import webpackStream from 'webpack-stream';

const { dest, parallel, series, src, watch } = gulp;

const paths = {};
paths.webProject = 'src/Buttercup.Web';
paths.scripts = `${paths.webProject}/scripts`;
paths.styles = `${paths.webProject}/styles`;
paths.assets = `${paths.webProject}/wwwroot/assets`;
paths.scriptAssets = `${paths.assets}/scripts`;
paths.styleAssets = `${paths.assets}/styles`;

const buildScriptsDev = () => webpackDevScripts().pipe(dest(paths.assets));

const buildScriptsProd = () =>
  webpackScripts({
    mode: 'production',
    output: { filename: 'scripts/[name].prod.js' },
  }).pipe(dest(paths.assets));

const buildScripts = parallel(buildScriptsDev, buildScriptsProd);

const buildStyles = () =>
  src(`${paths.styles}/main.less`)
    .pipe(less({ math: 'parens-division' }))
    .pipe(dest(paths.styleAssets))
    .pipe(rename({ suffix: '.prod' }))
    .pipe(cleanCss())
    .pipe(dest(paths.styleAssets));

const clean = () =>
  deleteAsync([`${paths.scriptAssets}/**/*`, `${paths.styleAssets}/**/*`]);

const watchScripts = () =>
  webpackDevScripts({
    watch: true,
    watchOptions: {
      ignored: /node_modules/,
    },
  }).pipe(dest(paths.assets));

const watchStylesAfterBuild = () =>
  watch(`${paths.styles}/**/*.less`, buildStyles);

const watchStyles = series(buildStyles, watchStylesAfterBuild);

const webpackDevScripts = (config) =>
  webpackScripts({
    mode: 'development',
    devtool: 'eval-cheap-module-source-map',
    output: { filename: 'scripts/[name].js' },
    ...config,
  });

const webpackScripts = (config) =>
  src(`${paths.scripts}/main.ts`).pipe(
    webpackStream(
      {
        resolve: {
          extensions: ['.js', '.ts'],
        },
        module: {
          rules: [
            {
              test: /\.ts$/,
              use: 'ts-loader',
              exclude: /node_modules/,
            },
          ],
        },
        ...config,
      },
      webpack,
    ),
  );

const build = parallel(buildScripts, buildStyles);

const rebuild = series(clean, build);

const watchAll = parallel(watchScripts, watchStyles);

export {
  build,
  buildScripts,
  buildScriptsDev,
  buildScriptsProd,
  buildStyles,
  clean,
  rebuild,
  watchAll as watch,
  watchScripts,
  watchStyles,
};

export default build;
