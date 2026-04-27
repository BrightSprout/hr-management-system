withOwner(document.currentScript.src.split("/").pop(), async function () {
  const userPermissions = document.body.dataset.userPermissions.split(",") ?? [];
  const needApprovals = {};
  const ApiEndpoints = {
    listRequests: "api/list-pending-requests",
  }

  const cached = {};

  async function cacheOrFetchJSON(url, option) {
    if (cached[url])
      return cached[url];
    if (option?.catchError) {
      try {
        const response = await fetch(url);
        if (response.ok) {
          cached[url] = await response.json();
          return cached[url];
        }
        return null;
      } catch (e) {}
    }
    const response = await fetch(url);
    cached[url] = await response.json();
    return cached[url];
  }

  function getCached(url) {
    if (!cached[url])
      throw new Error(`${url} does not hit`);
    return cached[url];
  }

  function updateCached(url, newValue) {
    if (!cached[url])
      throw new Error(`${url} does not hit`);
    return cached[url] = newValue;
  }

  function formatLocalDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  async function fetchJSON(url) {
    const response = await fetch(url);
    return await response.json();
  }

  async function createNotification({type,message,data}) {
    const response = await fetch("api/notification", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        type,
        message,
        data
      }),
    });
    return await response.json();
  }

  async function updateRequestStatus({id, decision}) {
    const response = await fetch("api/update-request-status", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        id,
        decision,
      }),
    });
    return await response.json();
  }

  async function performApprovalAction({id,status,type}) {
    const SideActions = {
      [CONSTANTS.REQUEST.EMPLOYEE_REGISTRATION]: async function(data) {
        if (status == "APPROVED") {
          await Swal.fire({
            icon: 'success',
            title: 'Employee Registered!',
            html: `
              <span>New Employee Login Credentials:</span>
              <div>
                <label for="username">username:</label>
                <input type="text" name="username" class="form-input p-2 rounded-xl" value="${data.username}" />
              </div>
              <div>
                <label for="password">password:</label>
                <input type="text" name="password" class="form-input p-2 rounded-xl" value="${data.password}" />
              </div>
            `,
            allowOutsideClick: false,
          });   
          await createNotification({
            type: "employee-registration-completion",
            message: `Employee Registration Completed`,
            data: {employee_id: id},
          });
        } else {
          await Swal.fire({
            icon: 'success',
            title: 'Rejected Employee Registration',
            text: 'Employee registration abandoned.',
            allowOutsideClick: false,
            showConfirmButton: false,
            timer: 1500,
          });
          await createNotification({
            type: "employee-rejection",
            message: `Rejected Employee`,
            data: {employee_id: id},
          });
        }
      },
      [CONSTANTS.REQUEST.LEAVE]: async function() {
        Swal.fire({
          icon: 'success',
          title: `Status ${status}!`,
          text: `The request is now ${status}...`,
        });
        await createNotification({
          type: `leave-status`,
          message: `Leave Employee Status Updated! `,
          data: {leave_id: id}
        });
      },
    }
    try {
      const data = await updateRequestStatus({id,decision: status}); 
      await SideActions[type](data.data);
      const needApprovals = getCached(ApiEndpoints.listRequests);
      delete needApprovals[id];
      updateCached(ApiEndpoints.listRequests,needApprovals);
      displayNeedApprovalsList(needApprovals);
      await displayPendingTotal();
    } catch (e) {
      console.log(e);
      Swal.fire({
        icon: 'error',
        title: `Updating Status Failed!`,
        text: `Something went wrong...`,
      });
    }

   
  }

  function displayNeedApprovalsList(needApprovals) {
    const DummyDesc = {
      [CONSTANTS.REQUEST.EMPLOYEE_REGISTRATION]: "This request is for registering a new employee.", 
      [CONSTANTS.REQUEST.LEAVE]: "This request is for a leave of an employee.", 
    }
    let values;
    document.querySelector("#need-approvals").innerHTML = (values = Object.values(needApprovals)).length > 0 ? values.map((needApproval,idx) => {
      const { id, type, status, requested_by_name, requested_at  } = needApproval;
      return `
        <tr class="hover:bg-white/30 transition">
          <td class="px-6 py-4 font-medium">${idx.toString().padStart(4,"0")}</td>
          <td class="px-6 py-4">${type.split("_").map(v => v[0].toUpperCase() + v.slice(1))}</td>
          <td class="px-6 py-4">
            <span
              class="inline-block px-2 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800">
              ${status}
            </span>
          </td>
          <td class="px-6 py-4">${DummyDesc[type]}</td>
          <td class="px-6 py-4">${requested_by_name}</td>
          <td class="px-6 py-4">${formatLocalDate(new Date(requested_at * 1000))}</td>
          <td class="px-6 py-4">
            <div class="class="flex flex-col sm:flex-row gap-2 justify-center items-stretch">
              ${userPermissions.includes(CONSTANTS.PERMISSION.MANAGE_REQUESTS) ? `
              <button
                data-id="${id}"
                data-type="${type}"
                data-status="APPROVED"
                class="action-btn flex-1 px-3 py-2 text-xs sm:text-sm font-medium text-white bg-green-500 rounded hover:bg-green-600 transition cursor-pointer">
                Approve
              </button>
              <button
                data-id="${id}"
                data-type="${type}"
                data-status="REJECTED"
                class="action-btn flex-1 px-3 py-2 text-xs sm:text-sm font-medium text-white bg-red-500 rounded hover:bg-red-600 transition cursor-pointer">
                Reject
              </button>
              `: ""}
            </div>
          </td>
          
        </tr>
      `;
    }): "<div class='font-bold p-5 text-center'>No Requests Found.</div>";
   
    for (let btn of document.querySelectorAll("#need-approvals tr .action-btn"))
      btn.addEventListener("click", () => performApprovalAction(btn.dataset));
  }

  async function init() {
    const needApprovalsList = await cacheOrFetchJSON(ApiEndpoints.listRequests);
    Object.assign(needApprovals, needApprovalsList);
    displayNeedApprovalsList(needApprovalsList);
  }

  await init();
});
