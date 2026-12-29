function loadTickets(){
    let p=new URLSearchParams();
    let s=document.getElementById("statusFilter").value;
    let t=document.getElementById("typeFilter").value;
    let k=document.getElementById("keywordInput").value;

    if(s) p.append("status",s);
    if(t) p.append("type",t);
    if(k) p.append("keyword",k);

    fetch("/api/tickets?"+p.toString(),{
        headers:{"Authorization":"Bearer "+token}
    }).then(function(r){return r.json()}).then(function(list){
        renderRows(list);
    });
}

function renderRows(list){
    let tb=document.getElementById("ticketBody");
    let total=document.getElementById("totalCount");
    total.textContent="(共"+list.length+"条)";

    if(list.length==0){
        tb.innerHTML='<tr><td colspan="8" class="page-empty">'+'暂无工单</td></tr>';
        return;
    }

    let html="";
    for(let i=0;i<list.length;i++){
        let x=list[i];
        let h=x.handler_name || "-";
        html+='<tr>';
        html+='<td>'+x.ticket_no+'</td>';
        html+='<td>'+x.title+'</td>';
        html+='<td>'+x.type+'</td>';
        let pt=priorityTag(x.priority);
        html+='<td>'+pt+'</td>';
        let stag=statusTag(x.status);
        html+='<td>'+stag+'</td>';
        html+='<td>'+h+'</td>';
        html+='<td>'+x.created_at+'</td>';
        html+='<td>'+actionLinks(x)+'</td>';
        html+='</tr>';
    }

    tb.innerHTML=html
    }
    
function actionLinks(x){
    let u="ticket-detail.html?id="+x.id;
    let me=user ? user.real_name : "";
    let isAdmin=user && user.role=="管理员";
    let s='<a class="link-blue" href="'+u+'">';
    s+="查看</a>";

    if(x.status=="新建" && isAdmin){
        s+='<a class="link-blue" href="'+u+'">';
        s+="分配</a>";
    }

    if(x.status=="处理中" && x.handler_name==me){
        s+='<a class="link-orange" href="'+u+'">';
        s+="处理</a>";
    }

    if(x.status=="待确认" && x.submitter_name==me){
        s+='<a class="link-blue" href="'+u+'">';
        s+="确认</a>"
    }

    return s;
}

loadTickets();

function priorityTag(p){
    let c="tag-gray";

    if(p=="高") c="tag-red";
    if(p=="中") c="tag-yellow";
    if(p=="低") c="tag-green";

    let s='<span class="tag ';
    s+=c;
    s+='">';
    s+=p;
    s+='</span>';

    return s;
}

function statusTag(st){
    let c="tag-gray";

    if(st=="新建") c="tag-blue";
    if(st=="处理中") c="tag-orange";
    if(st=="待确认") c="tag-purple";

    let s='<span class="tag ';
    s+=c;
    s+= '">' ;
    s+=st;
    s+= '</span>' ;

    return s;
}
