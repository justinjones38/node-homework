const { register, logon, logoff } = require("../controllers/userController");
const express = require("express");
const jwtMiddleware = require("../middleware/jwtMiddleware")
const router = express.Router();

router.use(jwtMiddleware)
router.post("/register", register);
router.post("/logon", logon);
router.post("/logoff", logoff);

module.exports = router;
