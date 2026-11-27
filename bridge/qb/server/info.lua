-- qb-core's version and database info.

--- The qb-core version whose API the bridge answers.
---@return string
function QBCore.Functions.GetCoreVersion() return '1.3.0' end

local sqlWarned = {}

--- qb-core's old `ExecuteSql(wait, query, cb)`: the query through oxmysql (ai-mysql answers it), `cb(rows)`; `wait`
--- is ignored, as in later qb-core versions.
--- Scripts calling it build their SQL by joining strings (no placeholders): each one is named once in the console.
---@param _ any
---@param query string
---@param cb? fun(rows: table)
function QBCore.Functions.ExecuteSql(_, query, cb)
    if type(query) ~= 'string' then return end
    local caller = GetInvokingResource() or 'unknown'
    if not sqlWarned[caller] then
        sqlWarned[caller] = true
        print(('^3[ai-core] %s uses QBCore.Functions.ExecuteSql, an old API without placeholders: if it puts player'
            .. ' input into the query it is open to SQL injection. Move it to oxmysql with ? placeholders.^0'):format(caller))
    end
    exports.oxmysql:query(query, {}, function(rows)
        if cb then cb(rows or {}) end
    end)
end

--- The paycheck interval in ms (qb-core's `Config.Money.PayCheckTimeOut` minutes).
---@return integer
function QBCore.Functions.PaycheckInterval()
    return math.floor((tonumber(QBCore.Config.Money.PayCheckTimeOut) or 10) * 60000)
end

--- qb-core's database info from the `mysql_connection_string` convar (only the database name).
---@return { exists: boolean, database: string }
function QBCore.Functions.GetDatabaseInfo()
    local details = { exists = false, database = '' }
    local connection = GetConvar('mysql_connection_string', '')
    if connection == '' then return details end
    if connection:find('mysql://') then
        local rest = connection:sub(9, -1)
        details.database = (rest:sub((rest:find('/') or #rest) + 1, -1):gsub('[%?]+[%w%p]*$', ''))
        details.exists = details.database ~= ''
        return details
    end
    for part in connection:gmatch('[^;]+') do
        local name = part:match('^%s*[Dd]atabase%s*=%s*(.-)%s*$')
        if name then
            details.database, details.exists = name, true
            return details
        end
    end
    return details
end
