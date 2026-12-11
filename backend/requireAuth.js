const jwt = require("jsonwebtoken");

function requireAuth(req, res, next) {
    const header = req.get("Authorization") || "";
    const [type, token] = header.split(" ");

    if (type !== "Bearer" || !token) {
        return res.status(401).json({ message: "Please log in." });
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ["HS256"]
        });

        req.user = { id: payload.sub, role: payload.role };
    } catch {
        return res.status(401).json({ message: "Invalid or expired token." });
    }

    next();
}

module.exports = requireAuth;