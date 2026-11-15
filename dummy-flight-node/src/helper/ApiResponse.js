// One consistent success envelope for every whitelabel-facing endpoint.
const success = (res, data = null, message = "OK", statusCode = 200, meta = undefined) =>
  res.status(statusCode).json({
    success: true,
    message,
    ...(meta ? { meta } : {}),
    data,
  });

const error = (res, message = "Internal Server Error", statusCode = 500, errors = null) =>
  res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
  });

module.exports = { success, error };
