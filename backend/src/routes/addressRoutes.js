const router = require("express").Router();
const { protect } = require("../middleware/authMiddleware");
const controller = require("../controllers/addressController");

router.use(protect);
router.get("/", controller.list);
router.post("/", controller.create);
router.patch("/:id", controller.update);
router.delete("/:id", controller.remove);

module.exports = router;
