---Routing buckets from ai-core's allocator: no two scripts ever share one; never `base + n` per script.
local core = exports['ai-core']

local ENTITY_TYPE = { ped = 1, vehicle = 2, object = 3 }

---@alias BucketList integer|integer[]

---@param list BucketList|nil
---@return table<integer, true>|nil
local function toSet(list)
    if list == nil then return nil end
    if type(list) == 'number' then return { [list] = true } end
    local set = {}
    for _, bucket in ipairs(list) do set[bucket] = true end
    return set
end

---Subscriptions of one event: every id, or keyed by one id.
local players, entities = { any = {}, keyed = {} }, { any = {}, keyed = {} }
local playerListening, entityListening, dropListening = false, false, false

---@return fun() unsubscribe
local function add(subs, key, sub)
    if key == nil then
        subs.any[sub] = true
        return function() subs.any[sub] = nil end
    end
    local set = subs.keyed[key]
    if not set then
        set = {}
        subs.keyed[key] = set
    end
    set[sub] = true
    return function()
        local current = subs.keyed[key]
        if not current or not current[sub] then return end
        current[sub] = nil
        if next(current) == nil then subs.keyed[key] = nil end
    end
end

---A copy: a handler may unsubscribe while the event runs.
local function of(subs, id)
    local list = {}
    for sub in pairs(subs.any) do list[#list + 1] = sub end
    local keyed = subs.keyed[id]
    if keyed then for sub in pairs(keyed) do list[#list + 1] = sub end end
    return list
end

local function passes(sub, bucket, old)
    return (not sub.to or sub.to[bucket] == true) and (not sub.from or sub.from[old] == true)
end

local function run(sub, id, bucket, old)
    local ok, err = pcall(sub.handler, id, bucket, old)
    if not ok then print(('^1[%s] bucket change handler failed: %s^0'):format(GetCurrentResourceName(), err)) end
end

local function playerChanged(player, bucket, old)
    local id = tonumber(player)
    if not id or type(bucket) ~= 'number' then return end
    old = tonumber(old) or 0
    for _, sub in ipairs(of(players, id)) do
        if passes(sub, bucket, old) then run(sub, id, bucket, old) end
    end
end

local function entityChanged(entity, bucket, old)
    local id = tonumber(entity)
    if not id or type(bucket) ~= 'number' then return end
    old = tonumber(old) or 0
    local kind, playerPed
    for _, sub in ipairs(of(entities, id)) do
        local ok = passes(sub, bucket, old)
        if ok and (sub.type ~= 0 or not sub.playerPeds) then
            if kind == nil then kind = DoesEntityExist(id) and GetEntityType(id) or 0 end
            if sub.type ~= 0 and kind ~= sub.type then ok = false end
            if ok and not sub.playerPeds and kind == 1 then
                if playerPed == nil then playerPed = IsPedAPlayer(id) end
                if playerPed then ok = false end
            end
        end
        if ok then run(sub, id, bucket, old) end
    end
end

return {
    ---A free bucket for this resource (no population, strict lockdown); `tag` names it in logs ("property:12").
    ---@param tag string
    ---@return integer
    acquire = function(tag) return core:AcquireBucket(tag) end,
    ---Gives a bucket back once its players are out; every bucket of a stopped resource goes back by itself.
    ---@return boolean
    release = function(id) return core:ReleaseBucket(id) end,

    ---A player moved to another routing bucket (the engine's `onPlayerBucketChange`, any script's
    ---`SetPlayerRoutingBucket`): `handler(source, bucket, oldBucket)`. Filter: `source` (ends by itself when that
    ---player drops), `to` / `from` (a bucket or a list). Returns the unsubscribe; never listen to the raw event.
    ---@param handler fun(source: integer, bucket: integer, oldBucket: integer)
    ---@param filter? { source?: integer, to?: BucketList, from?: BucketList }
    ---@return fun() unsubscribe
    onPlayerChange = function(handler, filter)
        filter = filter or {}
        if not playerListening then
            playerListening = true
            AddEventHandler('onPlayerBucketChange', playerChanged)
        end
        if filter.source and not dropListening then
            dropListening = true
            AddEventHandler('playerDropped', function() players.keyed[tonumber(source)] = nil end)
        end
        return add(players, filter.source, {
            handler = handler, to = toSet(filter.to), from = toSet(filter.from), type = 0, playerPeds = true,
        })
    end,

    ---An entity moved to another routing bucket (the engine's `onEntityBucketChange`): `handler(entity, bucket,
    ---oldBucket)`. Filter: `entity` (unsubscribe when done with it), `to` / `from`, `type` ('ped'|'vehicle'|'object'),
    ---`playerPeds` (false leaves out players' own peds; default included). Returns the unsubscribe.
    ---@param handler fun(entity: integer, bucket: integer, oldBucket: integer)
    ---@param filter? { entity?: integer, to?: BucketList, from?: BucketList, type?: 'ped'|'vehicle'|'object', playerPeds?: boolean }
    ---@return fun() unsubscribe
    onEntityChange = function(handler, filter)
        filter = filter or {}
        if not entityListening then
            entityListening = true
            AddEventHandler('onEntityBucketChange', entityChanged)
        end
        return add(entities, filter.entity, {
            handler = handler, to = toSet(filter.to), from = toSet(filter.from),
            type = filter.type and ENTITY_TYPE[filter.type] or 0, playerPeds = filter.playerPeds ~= false,
        })
    end,
}
