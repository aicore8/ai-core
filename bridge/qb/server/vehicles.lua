-- Vehicles (created on the server through ai-lib's `spawnVehicle`) and qb-core's vehicle callbacks.

local playerId, vec3 = BridgeQB.playerId, BridgeQB.vec3

---@param source? integer
---@param model string|integer
---@param coords? vector3|vector4|table
---@param warp? boolean
---@param kind? string the CreateVehicleServerSetter type; nil asks the player's client
---@param keys? boolean gives the player temporary keys
---@return integer vehicle the vehicle (0 when it could not be created)
local function spawn(source, model, coords, warp, kind, keys)
    if type(model) == 'number' then
        local entry = QBCore.Shared.VehicleHashes[model]
        if entry then model = entry.model
        elseif model % 1 ~= 0 then return 0 end
    elseif type(model) ~= 'string' or not model:match('^[%w_]+$') then
        return 0
    end
    local id = playerId(source)
    local position
    if coords ~= nil then
        local at = vec3(coords)
        if not at then return 0 end
        local heading = coords.w
        if type(coords) == 'table' then heading = heading or coords.heading or coords.h end
        position = { x = at.x, y = at.y, z = at.z, w = tonumber(heading) or 0.0 }
    else
        local ped = id and GetPlayerPed(id) or 0
        if ped == 0 then return 0 end
        local at = GetEntityCoords(ped)
        position = { x = at.x, y = at.y, z = at.z, w = GetEntityHeading(ped) }
    end
    local vehicle = aiLib.spawnVehicle({
        model = model,
        coords = position,
        asker = kind == nil and id or nil,
        type = kind,
        driver = warp and id or nil,
        keysTo = keys and id or nil,
        purpose = keys and 'temporary' or nil,
    })
    return vehicle or 0
end

--- qb-core's server vehicle (the type asked from the player's client).
---@param source integer
---@param model string|integer
---@param coords? vector3|vector4
---@param warp? boolean
---@return integer
function QBCore.Functions.SpawnVehicle(source, model, coords, warp)
    return spawn(source, model, coords, warp, nil, false)
end

---@param source integer
---@param model string|integer
---@param coords? vector3|vector4
---@param warp? boolean
---@return integer
function QBCore.Functions.CreateAutomobile(source, model, coords, warp)
    return spawn(source, model, coords, warp, 'automobile', false)
end

---@param source integer
---@param model string|integer
---@param vehtype string automobile, bike, boat, heli, plane, submarine, trailer or train
---@param coords? vector3|vector4
---@param warp? boolean
---@return integer
function QBCore.Functions.CreateVehicle(source, model, vehtype, coords, warp)
    return spawn(source, model, coords, warp, type(vehtype) == 'string' and vehtype or 'automobile', false)
end

-- qb-core's vehicle callbacks, asked by its client `SpawnVehicle` (admin `/car`, job garages, rentals). Admins spawn
-- any model anywhere. Other loaded players only while ai-core's panel switch `qbPlayerSpawns` is on (default off), in
-- a limited mode (idea from Kora's `qb-vehicles.lua`, GPL-3.0): an ordinary model of qb-core's shared vehicle list
-- (no emergency, military, aircraft, boats, trains or super cars), at their own position when seated (`warp`; no
-- teleport) or within 10 m otherwise, once per 2 s, at most 2 alive or on the way per player (the oldest goes), all
-- deleted when the player leaves (also one that finishes spawning after they left). The keys go to the asker.
local LIMITED_DISTANCE, LIMITED_COOLDOWN, LIMITED_LIVE = 10.0, 2000, 2
local BLOCKED = {
    emergency = true, military = true, helicopters = true, planes = true, boats = true, trains = true, super = true,
}
local lastAsk, live, pending = {}, {}, {}

---@param model unknown
---@return table|nil entry qb-core's shared vehicle entry
local function listedEntry(model)
    if type(model) == 'string' then return QBCore.Shared.Vehicles[model:lower()] end
    return type(model) == 'number' and QBCore.Shared.VehicleHashes[model] or nil
end

---@param source integer
---@param vehicle integer
local function track(source, vehicle)
    local list = live[source] or {}
    live[source] = list
    for i = #list, 1, -1 do
        if not DoesEntityExist(list[i]) then table.remove(list, i) end
    end
    list[#list + 1] = vehicle
    while #list > LIMITED_LIVE do
        local oldest = table.remove(list, 1)
        if DoesEntityExist(oldest) then DeleteEntity(oldest) end
    end
end

for name, create in pairs({ ['QBCore:Server:SpawnVehicle'] = false, ['QBCore:Server:CreateVehicle'] = true }) do
    QBCore.Functions.CreateCallback(name, function(source, cb, model, coords, warp)
        if (type(model) ~= 'string' and type(model) ~= 'number') or (coords ~= nil and not vec3(coords)) then return cb(nil) end
        local entry = listedEntry(model)
        local admin = Bridge.isAdmin(source)
        if not admin then
            local ped = GetPlayerPed(source)
            if ped == 0 or not QBCore.Functions.GetPlayer(source) or not Bridge.core:QbPlayerSpawns() then return cb(nil) end
            if not entry or BLOCKED[entry.category] then return cb(nil) end
            local now = GetGameTimer()
            if lastAsk[source] and now - lastAsk[source] < LIMITED_COOLDOWN then return cb(nil) end
            if (pending[source] or 0) >= LIMITED_LIVE then return cb(nil) end
            lastAsk[source] = now
            if warp == true then
                coords = nil
            elseif coords ~= nil and #(vec3(coords) - GetEntityCoords(ped)) > LIMITED_DISTANCE then
                return cb(nil)
            end
            pending[source] = (pending[source] or 0) + 1
        end
        local kind = create and (entry and entry.type or 'automobile') or nil
        -- pcall (yields are fine in Lua 5.4): an error must not leave the in-flight count up until a reconnect.
        local ok, vehicle = pcall(spawn, source, model, coords, warp == true, kind, true)
        if not ok then
            print(('^1[ai-core] QBCore:Server:SpawnVehicle failed: %s^0'):format(vehicle))
            vehicle = 0
        end
        if not admin then
            pending[source] = math.max((pending[source] or 1) - 1, 0)
            if not GetPlayerName(source) then
                if vehicle ~= 0 and DoesEntityExist(vehicle) then DeleteEntity(vehicle) end
                pending[source] = nil
                return cb(nil)
            end
        end
        if vehicle == 0 or not DoesEntityExist(vehicle) then return cb(nil) end
        if not admin then track(source, vehicle) end
        cb(NetworkGetNetworkIdFromEntity(vehicle))
    end)
end

AddEventHandler('playerDropped', function()
    local src = source
    lastAsk[src] = nil
    pending[src] = nil
    for _, vehicle in ipairs(live[src] or {}) do
        if DoesEntityExist(vehicle) then DeleteEntity(vehicle) end
    end
    live[src] = nil
end)
