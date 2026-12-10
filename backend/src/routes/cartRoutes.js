const router = require("express").Router();
const { protect } = require("../middleware/authMiddleware");
const controller = require("../controllers/cartController");

router.use(protect);
router.get("/", controller.get);
router.post("/items", controller.add);
router.patch("/items/:itemId", controller.update);
router.delete("/items/:itemId", controller.remove);
router.delete("/", controller.clear);

module.exports = router;
