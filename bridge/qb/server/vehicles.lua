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
-- any model anywhere. Other loaded players get the limited mode (idea from Kora's `qb-vehicles.lua`, GPL-3.0): only a
-- model of qb-core's shared vehicle list, within 75 m of their ped, once per 2 s, at most 2 alive per player (the
-- oldest goes), all deleted when the player leaves. The spawned car's keys go to the asker.
local LIMITED_DISTANCE, LIMITED_COOLDOWN, LIMITED_LIVE = 75.0, 2000, 2
local lastAsk, live = {}, {}

---@param model unknown
---@return boolean
local function listedModel(model)
    if type(model) == 'string' then return QBCore.Shared.Vehicles[model:lower()] ~= nil end
    return type(model) == 'number' and QBCore.Shared.VehicleHashes[model] ~= nil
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

for name, kind in pairs({ ['QBCore:Server:SpawnVehicle'] = false, ['QBCore:Server:CreateVehicle'] = 'automobile' }) do
    QBCore.Functions.CreateCallback(name, function(source, cb, model, coords, warp)
        if (type(model) ~= 'string' and type(model) ~= 'number') or (coords ~= nil and not vec3(coords)) then return cb(nil) end
        local admin = Bridge.isAdmin(source)
        if not admin then
            local ped = GetPlayerPed(source)
            if ped == 0 or not QBCore.Functions.GetPlayer(source) or not listedModel(model) then return cb(nil) end
            local now = GetGameTimer()
            if lastAsk[source] and now - lastAsk[source] < LIMITED_COOLDOWN then return cb(nil) end
            lastAsk[source] = now
            if coords ~= nil and #(vec3(coords) - GetEntityCoords(ped)) > LIMITED_DISTANCE then return cb(nil) end
        end
        local vehicle = spawn(source, model, coords, warp == true, kind or nil, true)
        if vehicle == 0 or not DoesEntityExist(vehicle) then return cb(nil) end
        if not admin then track(source, vehicle) end
        cb(NetworkGetNetworkIdFromEntity(vehicle))
    end)
end

AddEventHandler('playerDropped', function()
    local src = source
    lastAsk[src] = nil
    for _, vehicle in ipairs(live[src] or {}) do
        if DoesEntityExist(vehicle) then DeleteEntity(vehicle) end
    end
    live[src] = nil
end)
