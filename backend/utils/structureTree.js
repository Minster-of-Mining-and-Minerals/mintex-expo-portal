const { Structure } = require("../models");

/**
 * Returns the root structure id and all descendant structure ids.
 */
async function getDescendantStructureIds(rootStructureId) {
    const allStructures = await Structure.findAll({
        attributes: ["structure_id", "parent_id"],
    });

    const getDescendants = (parentId, list) => {
        let results = [parentId];
        list.forEach((s) => {
            if (s.parent_id === parentId) {
                results = results.concat(getDescendants(s.structure_id, list));
            }
        });
        return results;
    };

    const root = allStructures.find((s) => s.structure_id === rootStructureId);
    if (!root) return [rootStructureId];
    return getDescendants(rootStructureId, allStructures);
}

module.exports = { getDescendantStructureIds };
