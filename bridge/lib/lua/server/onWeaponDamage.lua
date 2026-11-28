---A player's hit on a networked entity owned by another client (the engine's `weaponDamageEvent`; a hit on an entity
---the shooter owns, a shot that hits nothing and deaths are not this). `handler(hit)` gets the hit read once:
---`attacker`, `victim` (entity, 0 when gone), `victimNetId`, `victimPlayer` (source or nil), `victimKind`
---('player'|'npc'|'vehicle'|'object'|nil), `weapon` (hash), `damage` (nil: from the weapon's metadata), `willKill`
---(damage type 3 only), `silenced`, `component` (damage types 2-3 only, else 0), `victimNetIds`, `cancelled`,
---`cancel()` (stops the damage: a safe zone; before any Wait). `weapon` is signed, like `GetHashKey` and
---`` `WEAPON_X` ``. Filter: `attacker`, `victimPlayer` (both end when that player drops), `victim` (a kind or a list),
---`weapon` (names or hashes), `lethal`; victim filters look at the first entity hit. Each handler runs in its own
---thread, so one that waits holds back no other. Returns the unsubscribe; never listen to the raw event.

local any, byAttacker, byVictim = {}, {}, {}
local total = 0
local listener, dropListening, lateCancelWarned = nil, false, false

local function toSet(list, map)
    if list == nil then return nil end
    if type(list) ~= 'table' then list = { list } end
    local set = {}
    for _, v in ipairs(list) do set[map and map(v) or v] = true end
    return set
end

---Signed 32-bit hash (Lua's own form: `GetHashKey`, joaat, backticks); the event may send it unsigned.
local function s32(n)
    n = math.tointeger(n)
    if not n then return 0 end
    n = n & 0xFFFFFFFF
    return n >= 0x80000000 and n - 0x100000000 or n
end

local function weaponHash(w)
    return s32(type(w) == 'number' and w or joaat(w))
end

local function playerOfPed(ped)
    local owner = NetworkGetEntityOwner(ped)
    if owner > 0 and GetPlayerPed(owner) == ped then return owner end
end

local KIND_OF_TYPE = { [2] = 'vehicle', [3] = 'object' }

local function collect(due, set, weapon, lethal)
    if not set then return end
    for sub in pairs(set) do
        if (not sub.weapons or sub.weapons[weapon]) and (sub.lethal == nil or sub.lethal == lethal) then
            due[#due + 1] = sub
        end
    end
end

local function run(sub, hit)
    local ok, err = pcall(sub.handler, hit)
    if ok then return end
    -- The first error, then one line per 100: a broken handler would otherwise print on every hit of a gunfight.
    sub.errors = sub.errors + 1
    if sub.errors % 100 == 1 then
        print(('^1[%s] weapon damage handler failed (%d time(s)): %s^0'):format(GetCurrentResourceName(), sub.errors, err))
    end
end

local function damaged(sender, data)
    local attacker = tonumber(sender)
    if not attacker or type(data) ~= 'table' then return end
    local weapon = s32(data.weaponType or 0)
    local lethal = data.willKill == true
    local due = {}
    collect(due, any, weapon, lethal)
    collect(due, byAttacker[attacker], weapon, lethal)
    if #due == 0 and next(byVictim) == nil then return end

    -- A hit the client named no entity for carries only the target players' peds in hitGlobalIds.
    local victimNetId = data.hitGlobalId or 0
    if victimNetId == 0 and type(data.hitGlobalIds) == 'table' then victimNetId = data.hitGlobalIds[1] or 0 end
    local victim = victimNetId ~= 0 and NetworkGetEntityFromNetworkId(victimNetId) or 0
    if victim ~= 0 and not DoesEntityExist(victim) then victim = 0 end
    local victimPlayer, victimKind
    if victim ~= 0 then
        local kind = GetEntityType(victim)
        if kind == 1 then
            victimPlayer = playerOfPed(victim)
            victimKind = victimPlayer and 'player' or 'npc'
        else
            victimKind = KIND_OF_TYPE[kind]
        end
    end
    if victimPlayer then collect(due, byVictim[victimPlayer], weapon, lethal) end
    if #due == 0 then return end

    local done = false
    local hit = {
        attacker = attacker, victim = victim, victimNetId = victimNetId, victimPlayer = victimPlayer,
        victimKind = victimKind, weapon = weapon,
        damage = data.overrideDefaultDamage == true and data.weaponDamage or nil,
        willKill = lethal, silenced = data.silenced == true, component = data.hitComponent or 0,
        victimNetIds = type(data.hitGlobalIds) == 'table' and data.hitGlobalIds or (victimNetId ~= 0 and { victimNetId } or {}),
        cancelled = false,
    }
    function hit.cancel()
        if done then
            if not lateCancelWarned then
                lateCancelWarned = true
                print(('^3[%s] hit.cancel() after a Wait does nothing: cancel before waiting^0'):format(GetCurrentResourceName()))
            end
            return
        end
        hit.cancelled = true
    end
    for _, sub in ipairs(due) do
        if (sub.victimPlayer == nil or sub.victimPlayer == victimPlayer)
            and (not sub.kinds or (victimKind ~= nil and sub.kinds[victimKind])) then
            -- Its own thread: a handler that waits detaches here and the others still run inside the event.
            Citizen.CreateThreadNow(function() run(sub, hit) end)
        end
    end
    done = true
    if hit.cancelled then CancelEvent() end
end

---`count` subscriptions ended; the engine listener goes with the last one.
local function ended(count)
    total = total - count
    if total > 0 or not listener then return end
    RemoveEventHandler(listener)
    listener = nil
end

local function countOf(set)
    local n = 0
    for _ in pairs(set) do n = n + 1 end
    return n
end

local function keyedAdd(map, key, sub)
    if not dropListening then
        dropListening = true
        AddEventHandler('playerDropped', function()
            local src = source
            local n = 0
            if byAttacker[src] then n = n + countOf(byAttacker[src]); byAttacker[src] = nil end
            if byVictim[src] then n = n + countOf(byVictim[src]); byVictim[src] = nil end
            if n > 0 then ended(n) end
        end)
    end
    local set = map[key]
    if not set then
        set = {}
        map[key] = set
    end
    set[sub] = true
    return function()
        local current = map[key]
        if not current or not current[sub] then return false end
        current[sub] = nil
        if next(current) == nil then map[key] = nil end
        return true
    end
end

---@param handler fun(hit: table)
---@param filter? { attacker?: integer, victimPlayer?: integer, victim?: string|string[], weapon?: string|integer|(string|integer)[], lethal?: boolean }
---@return fun() unsubscribe
return function(handler, filter)
    filter = filter or {}
    local sub = {
        handler = handler, victimPlayer = filter.victimPlayer, lethal = filter.lethal, errors = 0,
        kinds = toSet(filter.victim), weapons = toSet(filter.weapon, weaponHash),
    }
    local remove
    if filter.attacker ~= nil then
        remove = keyedAdd(byAttacker, filter.attacker, sub)
    elseif filter.victimPlayer ~= nil then
        remove = keyedAdd(byVictim, filter.victimPlayer, sub)
    else
        any[sub] = true
        remove = function()
            if not any[sub] then return false end
            any[sub] = nil
            return true
        end
    end
    total = total + 1
    if not listener then listener = AddEventHandler('weaponDamageEvent', damaged) end
    return function()
        if remove() then ended(1) end
    end
end
