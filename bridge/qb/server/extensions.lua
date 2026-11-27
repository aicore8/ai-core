-- QB's AddMethod / AddField on Player objects (loaded, offline and detached ones).

---@param value any
---@return boolean
local function isCallable(value)
    if type(value) == 'function' then return true end
    return type(value) == 'table' and type(rawget(value, '__cfx_functionReference')) == 'string'
end

--- QB's AddMethod / AddField on a Player object (fields at its root, methods in `Functions`).
---@param player QBPlayer
---@param functions QBPlayerFunctions
local function addExtensions(player, functions)
    functions.AddMethod = function(name, handler)
        if type(name) ~= 'string' or not isCallable(handler) then return false end
        player[name] = handler
        functions[name] = handler
        return true
    end
    functions.AddField = function(name, value)
        if type(name) ~= 'string' or isCallable(value) or name == 'PlayerData' or name == 'Functions' or name == 'Offline' then return false end
        player[name] = value
        return true
    end
    -- Older qb-core names some scripts still call (list from Kora's qb-core compat, GPL-3.0).
    functions.GetItemInSlot = functions.GetItemInSlot or functions.GetItemBySlot
    functions.AddJobRep = functions.AddJobRep or functions.AddJobReputation
    --- qb-core's SetJobData(key, value): only `onduty` maps onto ai-core (a job's other fields are its definition).
    functions.SetJobData = functions.SetJobData or function(key, value)
        if key ~= 'onduty' or not functions.SetJobDuty then return false end
        functions.SetJobDuty(value == true)
        return true
    end
    --- qb-core's SetGangData: a gang's fields are its ai-core definition, nothing to write per player.
    functions.SetGangData = functions.SetGangData or function() return false end
end

BridgeQB.isCallable = isCallable
BridgeQB.addExtensions = addExtensions
