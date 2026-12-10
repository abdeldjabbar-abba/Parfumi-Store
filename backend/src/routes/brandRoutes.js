const router = require("express").Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const controller = require("../controllers/brandController");

router.get("/", controller.list);
router.get("/:id", controller.getOne);
router.post("/", protect, authorize("admin"), controller.create);
router.patch("/:id", protect, authorize("admin"), controller.update);
router.delete("/:id", protect, authorize("admin"), controller.remove);

module.exports = router;
