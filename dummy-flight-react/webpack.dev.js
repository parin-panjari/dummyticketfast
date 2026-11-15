const path = require("path");
const { merge } = require("webpack-merge");
const ReactRefreshWebpackPlugin = require("@pmmmwh/react-refresh-webpack-plugin");
const common = require("./webpack.common");

module.exports = merge(common, {
  mode: "development",
  devtool: "eval-source-map",
  output: {
    filename: "js/[name].bundle.js",
  },
  module: {
    rules: [
      {
        test: /\.css$/i,
        use: ["style-loader", "css-loader", "postcss-loader"],
      },
    ],
  },
  plugins: [new ReactRefreshWebpackPlugin()],
  devServer: {
    static: { directory: path.resolve(__dirname, "public") },
    host: "127.0.0.1",
    port: 3100,
    open: false,
    hot: true,
    compress: true,
    historyApiFallback: true,
    client: { overlay: { errors: true, warnings: false } },
    // Proxy /api to the Node backend during development.
    proxy: [
      {
        context: ["/api"],
        // Match the backend's explicit IPv4 loopback bind. On some systems,
        // `localhost` resolves to ::1 while the API listens only on 127.0.0.1.
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
      },
    ],
  },
});
