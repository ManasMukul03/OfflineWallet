import ApiError from "../utils/ApiError.js";

const errorHandler = (err, req, res, next) => {
    console.error(err); //  log for debugging

    //  Known errors (your custom errors)
    if (err instanceof ApiError) {
        return res.status(err.statusCode).json({
            success: false,
            message: err.message
        });
    }

    //  Unknown errors (internal bugs)
    return res.status(500).json({
        success: false,
        message: "Internal Server Error"
    });
};

export default errorHandler;