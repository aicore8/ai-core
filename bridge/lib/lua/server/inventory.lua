---Items through ai-core's inventory layer: the active inventory (ai-inventory, or another the panel picks) answers.
---`inv` is a player server id or another inventory's id (stash name, plate).
local core = exports['ai-core']
return {
    addItem = function(inv, item, count, metadata, slot) return core:AddItem(inv, item, count, metadata, slot) end,
    removeItem = function(inv, item, count, metadata, slot) return core:RemoveItem(inv, item, count, metadata, slot) end,
    getItemCount = function(inv, item, metadata) return core:GetItemCount(inv, item, metadata) end,
    hasItem = function(inv, item, count) return core:HasItem(inv, item, count or 1) end,
    canCarryItem = function(inv, item, count, metadata) return core:CanCarryItem(inv, item, count, metadata) end,
    ---Whether all the items fit together (one trade, one reward): weight and space shared.
    ---@param items { name: string, count: integer, metadata?: table }[]
    canCarryItems = function(inv, items) return core:CanCarryItems(inv, items) end,
    ---Writes a player's inventory now; `cb(true)` once written, `cb(false)` when the inventory has no way.
    ---@param cb fun(saved: boolean)
    save = function(source, cb) core:SaveInventory(source, cb) end,
    getItems = function(inv) return core:GetItems(inv) end,
    ---Whether the active inventory reports item count changes (`onCount`); false while none runs.
    reportsCounts = function() return core:ReportsItemCounts() == true end,
    ---Runs `handler(source, item, count, previous)` each time a player's total of an item changes (a move inside the
    ---inventory is none). Only inventories that report it send these (`reportsCounts`, ai-inventory).
    ---@param handler fun(source: integer, item: string, count: integer, previous: integer)
    onCount = function(handler)
        AddEventHandler('ai-core:itemCount', function(source, changes)
            if type(source) ~= 'number' or type(changes) ~= 'table' then return end
            for _, c in ipairs(changes) do
                if type(c) == 'table' and type(c[1]) == 'string' and type(c[2]) == 'number' then
                    handler(source, c[1], c[2], tonumber(c[3]) or 0)
                end
            end
        end)
    end,
    ---An inventory's stacks by slot.
    ---@return table<integer, table>
    itemsBySlot = function(inv)
        local out = {}
        for _, stack in ipairs(core:GetItems(inv) or {}) do out[stack.slot] = stack end
        return out
    end,
    ---The first stack of an item in an inventory, or nil.
    ---@return table?
    firstStack = function(inv, item)
        for _, stack in ipairs(core:GetItems(inv) or {}) do
            if stack.name == item then return stack end
        end
    end,
    clearInventory = function(inv) return core:ClearInventory(inv) end,
    ---@param jobs? string[] only members of these jobs open it
    registerStash = function(name, label, slots, maxWeight, jobs) core:RegisterStash(name, label, slots, maxWeight, jobs) end,
    openInventory = function(src, inv) return core:OpenInventory(src, inv) end,
    ---Kept by ai-core: works for inventories that start later and survives an inventory restart. The handler gets
    ---`(source, { name, slot, count, metadata })`; returning false keeps the item.
    registerUsableItem = function(name, handler) return core:RegisterUsableItem(name, handler) end,
    getItemDefinition = function(name) return core:GetItemDefinition(name) end,
    ---Every item definition of the active inventory, by name.
    ---@return table<string, table>
    getItemDefinitions = function() return core:GetItemDefinitions() or {} end,
    ---Replaces the metadata of the stack at `slot`; false when the inventory could not.
    setItemMetadata = function(inv, slot, metadata) return core:SetItemMetadata(inv, slot, metadata) end,
    ---A player's weight limit in grams until the inventory reloads it; false when the inventory has no way.
    setMaxWeight = function(src, grams) return core:SetMaxWeight(src, grams) end,
    ---@return string[] names of every item a usable handler is registered for
    usableItems = function() return core:GetUsableItems() end,
    ---Kept by ai-core like stashes; `items` are `{ name, price }`.
    registerShop = function(name, label, items) core:RegisterShop(name, label, items) end,
    ---Opens a registered shop on the player's screen without range or access checks (check before).
    openShop = function(src, name) return core:OpenShop(src, name) end,
}
