//  Runs AFTER protect, so req.user is already populated.
//  Guards system-wide operations (batch reconciliation)
//  that must never be triggerable by an ordinary user.
export const requireAdmin = (req, res, next) => {

    if (!req.user || req.user.role !== "admin") {

        return res.status(403).json({
            success: false,
            message: "Admin access required"
        });
    }

    next();
};
