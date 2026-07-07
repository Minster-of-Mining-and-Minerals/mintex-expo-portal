const express = require("express");
const router = express.Router();

const {
    validateCreateStructure,
    validateUpdateStructure,
    validateAddUsers,
    validateRemoveUser,
    validateAddPermissionGroups,
    validateRemovePermissionGroup,
} = require("../../validators/structure/structureValidator");

const {
    createStructure,
    getStructures,
    getStructureById,
    updateStructure,
    deleteStructure,
    addUsersToStructure,
    removeUserFromStructure,
    addPermissionGroupsToStructure,
    removePermissionGroupFromStructure,
} = require("../../controllers/structure/structureController");
const {
    authenticateToken,
    checkPermission,
} = require("../../middlewares/authMiddleware");

// ================= CRUD =================

router.post(
    "/",
    authenticateToken,
    checkPermission("structures", "create"),
    validateCreateStructure,
    createStructure
);
router.get(
    "/",
    authenticateToken,
    checkPermission("structures", "read"),
    getStructures
);
router.get(
    "/:id",
    authenticateToken,
    checkPermission("structures", "read"),
    getStructureById
);
router.put(
    "/:id",
    authenticateToken,
    checkPermission("structures", "update"),
    validateUpdateStructure,
    updateStructure
);
router.delete(
    "/:id",
    authenticateToken,
    checkPermission("structures", "delete"),
    deleteStructure
);

// ================= USERS =================

router.post("/users/add", validateAddUsers, addUsersToStructure);
router.post("/users/remove", validateRemoveUser, removeUserFromStructure);

// ================= PERMISSION GROUPS =================

router.post(
    "/permission-groups/add",
    validateAddPermissionGroups,
    addPermissionGroupsToStructure
);

router.post(
    "/permission-groups/remove",
    validateRemovePermissionGroup,
    removePermissionGroupFromStructure
);

module.exports = router;