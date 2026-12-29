// 工单详情页

let query = new URLSearchParams(location.search);

const ticketId = query.get("id");

if(!ticketId){
    location.href = "index.html";
}

let modalMode = "assign";

function api(url,opt){
    opt = opt || {};
    opt.headers = Object.assign({
        "Authorization":"Bearer "+token,"Content-Type":"application/json"
    },opt.headers || {});

    return fetch(url,opt).then(function(r){
        return r.json().then(function(d){
            if(!r.ok){
                let msg = d.detail || "请求失败";
                throw new Error(msg);
            }
            return d;
        });
    });
}

function loadDetail(){
    api("/api/tickets/" + ticketId).then(function(d){
        renderDetail(d);
        renderLogs(d.logs);
        renderActions(d);
    }).catch(function(e){
        alert(e.message);
    });
}

function renderDetail(d){
    document.getElementById("ticketNo").textContent = d.ticket_no;
    renderStatus(d.status);
    document.getElementById("dTitle").textContent = d.title;
    document.getElementById("dType").textContent = d.type;
    document.getElementById("dPriority").textContent = d.priority;
    document.getElementById("dSubmitter").textContent = d.submitter_name || "-";
    document.getElementById("dHandler").textContent = d.handler_name || "未分配";
    document.getElementById("dCreated").textContent = d.created_at;
    document.getElementById("dUpdated").textContent = d.updated_at;
    document.getElementById("dDesc").textContent = d.description || "无";
}

function renderStatus(st){
    let c = "tag-grey";

    if(st == "新建") c = "tag-blue";
    if(st == "处理中") c = "tag-orange";
    if(st == "待确认") c = "tag-purple";

    let el = document.getElementById("statusTag")

    el.className = "tag " + c;
    el.textContent = st;
}

function renderLogs(logs){
    let ul = document.getElementById("logList");
    if(!logs || logs.lenth == 0){
        ul.innerHTML = '<li class="log-content">' + "暂无记录</li>" ;

        return;
    }
    let html ="";
    for(let i = 0; i < logs.lenth;i++){
        let x = logs[i];
        html += "<li>" ;
        html += '<span class="log-action">' ;
        html += x. action ;
        html += "</span>" ;
        html += '<span class="log-time">' ;
        html += x. created_at ;
        html += "</span>" ;
        html += '<div class="log-content">' ;
        html += x. operator_name ;
        html += "：" + x. content ;
        html += "</div>" ;
        html += "</li>" ;
    }
    ul.innerHTML = html;
}

function renderActions(d){
    let isAdmin = user && user.role == "管理员";
    let isHandler = user && d.handler_id == user.id;
    let isSubmitter = user && d.submitter_id == user.id;
    let html ="";
    if(d.status == "新建" && isAdmin){
        html += btn(
            "分配","assign","btn-primary"
        );
    }
    if(d.status == "处理中" && isAdmin){
        html += btn(
            "改派","reassign","btn-plain"
        );
    }
    if(d.status == "处理中" && isHandler){
        html += btn(
            "处理完成","complete","btn-primary"
        );
    }
    if(d.status == "处理中" && (isAdmin || isHandler)){
        html += btn(
            "直接关闭","close","btn-plain"
        );
    }
    if(d.status == "待确认" && isSubmitter){
        html += btn(
            "确认关闭","confirm","btn-primary"
        );
    }
    html += btn(
        "退回","reject","btn-plain"
    );

if(isAdmin || isHandler || isSubmitter){
    html += btn(
        "添加备注","remark","btn-plain"
    );
}

document.getElementById("actionBar").innerHTML = html;
}

function btn(text,act,cls){
    return'<button class="' +cls + '" data-act="' + act + '">' +text+"</button>";
}

function doAction(act){
    let names = {
        complete:"处理完成",
        close:"直接关闭",
        confirm:"确认关闭"
        reject:"退回"
    };
    let tip = "确定要" + name[act] + "吗?";

    if(!confirm(tip)){
        return;
    }

    api("/api/tickets" + ticketId + "/" + act,{
        method:"POST"
    }).then(function(){
        loadDetail();
    }).catch(function(e){
        alert(e.message);
    });
}

function addRemark(){
    let text = prompt("请输入备注内容");
    if(text===null){
        return;
    }
    text = text.trim();
    if(!text){
        alert("备注内容不能为空");
        return;
    }
    api("/api/tickets/" + ticketId + "/remark",{
        method:"POST",
        body:JSON.stringify({
            content:text
        })
    }).then(function(){
        loadDetail();
    }).catch(function(e){
        alert(e.message);
    });
}

function openModal(mode){
    modalMode = mode;
    let title = document.getElementById("assignTitle")
    if(mode == "assign"){
        title.textContent = "分配工单";
    }else{
        title.textContent = "改派工单";
    }
    api("api/auth/users").then(function(list){
        let sel = document.getElementById("handlerSelect");

        let html = '<option value="">' ;
        html += "请选择处理人</option>" ;
        for(let i = 0; i<list.length;i++){
            let u = list[i];
            if(u.role!="运维人员") continue;
            if(u.status != "正常") continue;
            let opt = '<option value="' + u. id + '">' ;
            html += opt + u. real_name + "</option>" ;
        }
        sel.innerHTML = html;
        document.getElementById("assignMask").classList.add("show");
    }).catch(function(e){
        alert(e.message);
    });
}

function closeModal(){
    document.getElementById("assignMask").classList.remove("show");
}
document.getElementById("assignCancel").addEventListener("click",closeModal);
document.getElementById("assignOk").addEventListener("click",function(){
    let sel = document.getElementById("handlerSelect");
    let hid = sel.value;
    if(!hid){
        alert("请选择处理人");
        return;
    }
    let url = "/assign";
    if(modalMode == "reassign"){
        url = "/reassign";
    }
    let body = JSON.stringify({
        handler_id:Number(hid)
    });
    api("/api/tickets/" + ticketId + url,{
        method:"POST",
        body:body
    }).then(function(){
        closeModal();
        loadDetail();
    }).catch(function(e){
        alert(e.message);
    });
});

document.getElementById("actionBar").addEventListener("click",function(e){
    let el = e.target;
    let act = el.getAttribute("data-act");
    if(!act) return;
    if(act=="assign" || act =="reassign"){
        openModal(act);
        return;
    }
    if(act == "remark"){
        addRemark();
        return;
    }
    doAction(act);
});
if(token && tickId){
    loadDetail();
}