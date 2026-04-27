withOwner(document.currentScript.src.split("/").pop(),async function (){
  const userPermissions = document.body.dataset.userPermissions.split(",") ?? [];
  const ApiEndpoints = {
    listEmployees: "api/list-employees",
    listDepartments: "api/list-departments",
    listTodayAttendances: "api/list-today-attendances",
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

  function cacheStore(key,value) {
    return (cached[key] = value);
  }

  function formatTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    const hour12 = hours % 12 || 12;
    const ampm = hours >= 12 ? "PM" : "AM";

    return `${hour12.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")} ${ampm}`;
  }

  function simpleTimeConverter(seconds) {
    const units = [
      { label: "year", seconds: 31536000 },
      { label: "month", seconds: 2592000 },
      { label: "day", seconds: 86400 },
      { label: "hour", seconds: 3600 },
      { label: "minute", seconds: 60 },
      { label: "second", seconds: 1 }
    ];

    for (const u of units) {
      const interval = Math.floor(seconds / u.seconds);
      if (interval >= 1)
        return `${interval} ${u.label}${interval > 1 ? "s" : ""}`;
    }
    return "1 second";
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

  function formatLocalDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function formatStringToNormal(str) {
    return str ? str.split("_").map(word => word[0] + word.slice(1).toLowerCase()).join(" "): "";
  }
    
async function getBase64ImageFromUrl(url) {
  const response = await fetch(url);
  const blob = await response.blob();
  
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result); // reader.result is Base64 string
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function generatePDF({ title, reportInfo, tableHeaders, tableData, fileName }) {
  const leftLogo = await getBase64ImageFromUrl("public/assets/images/logo-1.png");
  const rightLogo = await getBase64ImageFromUrl("public/assets/images/logo-2.png");

  const docDefinition = {
    content: [

      {
        columns: [
          { image: leftLogo, width: 60, alignment: "left" },
          {
            stack: [
              { text: "BARANGAY MAMATID", style: "mainHeader" },
              { text: "HR Management System", style: "subHeader" },
              { text: title, style: "reportTitle" },
            ],
            alignment: "center",
            width: "*",
          },
          { image: rightLogo, width: 60, alignment: "right" },
        ],
        margin: [0, 0, 0, 20],
      },

      {
        canvas: [
          {
            type: "line",
            x1: 0,
            y1: 0,
            x2: 515,
            y2: 0,
            lineWidth: 2,
            lineColor: "#34495e",
          },
        ],
        margin: [0, 10, 0, 15],
      },

      { text: "REPORT INFORMATION", style: "sectionTitle", margin: [0, 0, 0, 10] },
      {
        table: {
          widths: [120, "*", 120, "*"],
          body: reportInfo,
        },
        layout: "noBordersCustom",
        margin: [0, 0, 0, 25],
      },

      { text: title.toUpperCase(), style: "sectionTitle", margin: [0, 0, 0, 10] },
      {
        table: {
          headerRows: 1,
          widths: tableHeaders.map(() => "*"),
          body: [
            tableHeaders.map((h) => ({ text: h, style: "tableHeader" })),
            ...tableData.map((row) =>
              row.map((val) => ({ text: val, style: "tableCellCenter" }))
            ),
          ],
        },
        layout: "tableLayoutCustom",
        margin: [0, 0, 0, 25],
      },
    ],

    styles: {
      mainHeader: { fontSize: 20, bold: true, color: "#2c3e50" },
      subHeader: { fontSize: 14, color: "#34495e", margin: [0, 2, 0, 2] },
      reportTitle: { fontSize: 11, italics: true, color: "#7f8c8d" },
      sectionTitle: { fontSize: 12, bold: true, color: "#2c3e50" },
      infoLabel: { fontSize: 10, bold: true, color: "#34495e" },
      infoValue: { fontSize: 10, color: "#2c3e50" },
      tableHeader: { bold: true, fontSize: 10, color: "#2c3e50", alignment: "center" },
      tableCellCenter: { fontSize: 10, color: "#2c3e50", alignment: "center" },
    },

    footer: function (currentPage, pageCount) {
      return {
        columns: [
          {
            text: "Generated by Barangay Mamatid HR System",
            fontSize: 8,
            color: "#7f8c8d",
            alignment: "left",
          },
          {
            text: `Page ${currentPage} of ${pageCount}`,
            fontSize: 8,
            color: "#7f8c8d",
            alignment: "right",
          },
        ],
        margin: [40, 10, 40, 0],
      };
    },

    pageMargins: [40, 60, 40, 80],

    layout: {
      noBordersCustom: {
        hLineWidth: () => 0,
        vLineWidth: () => 0,
        paddingLeft: () => 0,
        paddingRight: () => 0,
        paddingTop: () => 2,
        paddingBottom: () => 2,
      },
      tableLayoutCustom: {
        fillColor: function (rowIndex) {
          return rowIndex === 0
            ? "#f8f9fa"
            : rowIndex % 2 === 0
            ? "#ffffff"
            : "#fafbfc";
        },
        hLineWidth: function (i, node) {
          return i === 0 || i === 1 || i === node.table.body.length ? 1 : 0.5;
        },
        vLineWidth: () => 0.5,
        hLineColor: (i, node) =>
          i === 0 || i === 1 || i === node.table.body.length ? "#34495e" : "#dee2e6",
        vLineColor: () => "#dee2e6",
      },
    },
  };

  pdfMake
    .createPdf(docDefinition)
    .download(`${fileName}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

  function displayAttendanceRecords({attendances}) {
    if (!document.querySelector("#attendance-records"))
      return;
    document.querySelector("#attendance-records").innerHTML = Object.values(attendances).map(attendance => {
      const departmentId = getCached("employeeBIOMap")?.[attendance.biometric_id]?.jobs?.department_id;
      if (!departmentId)
        return "";
      const department = getCached(ApiEndpoints.listDepartments)?.[departmentId];
      const {first_name,middle_name,last_name,position} = attendance.employee;
      const noEmployeeData = !first_name && !last_name && !position;
      const StatusColors = {
        "PRESENT": "green",
        "PRESENT+UNDERTIME": "lime",
        "PRESENT+OVERTIME": "emerald",
        "LATE": "yellow",
        "LATE+UNDERTIME": "orange",
        "LATE+OVERTIME": "lime",
      };
      let status = "PRESENT";
      const inDiff = attendance.clock_in - department.clock_in;
      const gracePeriod = CONSTANTS.ATTENDANCE_GRACE_PERIOD;
      if (inDiff > gracePeriod) 
        status = "LATE";
      else 
        status = "PRESENT";

      if (attendance.clock_out) {
        const outDiff = attendance.clock_out - department.clock_out;
        if (outDiff > gracePeriod)
          status += "+OVERTIME";
        else if (outDiff < -gracePeriod)
          status += "+UNDERTIME";
      }
      const statusColor = StatusColors[status];

      return `
        <tr class="hover:bg-gray-50">
          <td class="px-6 py-4 font-medium text-gray-900">${noEmployeeData ? "[NO EMPLOYEE IS CONNECTED TO THIS DATA]" : `${first_name ?? ""} ${middle_name ?? ""} ${last_name ?? ""}`}</td>
          <td class="px-6 py-4 text-gray-700">${formatStringToNormal(position)}</td>
          <td class="px-6 py-4 text-gray-700">${attendance.biometric_id}</td>
          <td class="px-6 py-4 text-green-600">${formatTime(attendance.clock_in)}</td>
          <td class="px-6 py-4 text-red-600">${attendance.clock_out ? formatTime(attendance.clock_out) : "--"}</td>
          <td class="px-6 py-4">
              <span class="px-2 py-1 text-xs rounded-full bg-${statusColor}-100 text-${statusColor}-600">${status.split("+").map(v => v[0] + v.slice(1).toLowerCase()).join(" + ")}</span>
          </td>          
        </tr>
      `;
    }).join("\n");
  }

  async function init() {
    const employees = await cacheOrFetchJSON(ApiEndpoints.listEmployees);
    const departments = await cacheOrFetchJSON(ApiEndpoints.listDepartments);
    const attendances = Object.fromEntries(Object.values(await cacheOrFetchJSON(ApiEndpoints.listTodayAttendances))
      .map(v => ([`${v.biometric_id}:${v.attended_date}`,v])));
    updateCached(ApiEndpoints.listTodayAttendances,attendances);
    cacheStore("employeeBIOMap", Object.fromEntries(Object.values(employees).map(v => ([v.biometric_id,v]))));
    const employeesAttendancesDict = {};

    const today = new Date();
    const todayString = today.toLocaleDateString("en-US", {year:"numeric",month:"long",day:"numeric"});
    let totalPresent = 0;
    let totalAbsent = 0;

    for (let attendance of Object.values(attendances)) {
      if (employeesAttendancesDict[attendance.biometric_id])
        employeesAttendancesDict[attendance.biometric_id][attendance.attended_date] = attendance;
      else 
        employeesAttendancesDict[attendance.biometric_id] = {
          [attendance.attended_date]: attendance
        };
    }

    for (let employee of Object.values(employees)) {
      const department = departments[employee.jobs.department_id];  
      if (department.dayoffs.includes(today.getDay())) 
        continue;
      if (employeesAttendancesDict[employee.biometric_id]?.[formatLocalDate(today)])
        totalPresent++;
      else
        totalAbsent++;
    }

    displayAttendanceRecords({attendances});
    if (document.querySelector("#today-date"))
      document.querySelector("#today-date").innerHTML = todayString;
    if (document.querySelector(".today-summary-btn")) {
      document.querySelector(".today-summary-btn").addEventListener("click", async () => {
        await generatePDF({
          title: "Today's Attendance Summary",
          reportInfo: [
            ["Date", todayString],
            ["Total Present", totalPresent],
            ["Total Absent", totalAbsent],
          ],
          tableHeaders: ["Name", "Role","Time in", "Time out", "Status"],
          tableData: Object.values(attendances).map(attendance => {
            const departmentId = getCached("employeeBIOMap")?.[attendance.biometric_id]?.jobs?.department_id;
            if (!departmentId)
              return;
            const department = getCached(ApiEndpoints.listDepartments)?.[departmentId];
            const {first_name, middle_name, last_name, position} = attendance.employee;
            let status = "PRESENT";
            const inDiff = attendance.clock_in - department.clock_in;
            const gracePeriod = CONSTANTS.ATTENDANCE_GRACE_PERIOD;
            if (inDiff > gracePeriod) 
              status = "LATE";
            else 
              status = "PRESENT";

            if (attendance.clock_out) {
              const outDiff = attendance.clock_out - department.clock_out;
              if (outDiff > gracePeriod)
                status += "+OVERTIME";
              else if (outDiff < -gracePeriod)
                status += "+UNDERTIME";
            }
            return [`${first_name} ${middle_name} ${last_name}`, formatStringToNormal(position), formatTime(attendance.clock_in), formatTime(attendance.clock_out),status];
          }).filter(Boolean),
          fileName: "attendance_summary",
        });
      });
    }
  }
  
const modalWrapper = document.querySelector('.attendance-wrapper');

const AttendanceApi = {
  clockIn: async function ({biometric_id,attended_date,time}) {
    const response = await fetch("api/employee-clock_in", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({biometric_id, attended_date, clock_in: time})
    });
    if (!response.ok || !(await response.json()).success)
      throw new Exception("Clock In Failed!");
  },
  clockOut: async function ({biometric_id,attended_date,time}) {
    const response = await fetch("api/employee-clock_out", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({biometric_id, clock_out: time})
    });
    if (!response.ok || !(await response.json()).success)
      throw new Exception("Clock Out Failed!");
  },
}

async function handleSubmitAttendance(e) {
  e.preventDefault();
  const formData = new FormData(this);
  const currDate = new Date(); 
  try {
    const biometric_id = Number(formData.get("biometric_id"));
    const attended_date = formatLocalDate(currDate);
    const attendanceType = formData.get("att-type");
    const time = (currDate.getHours() * 3600) + (currDate.getMinutes() * 60) + (currDate.getSeconds());
    const attendances = getCached(ApiEndpoints.listTodayAttendances);
    const {first_name,middle_name,last_name,jobs} = getCached(ApiEndpoints.listEmployees)[formData.get("employee_id")]; 
    const record = attendances[`${biometric_id}:${attended_date}`];
    if (attendanceType == "clockIn") {
      if (record)
        throw new Error("Already in");
      attendances[`${biometric_id}:${attended_date}`] = {
        biometric_id,
        attended_date,
        biometric_id,
        clock_in: time,
        clock_out: null,
        employee: {
          first_name,middle_name,last_name,
          position: jobs.position
        }
      };
    } else if (attendanceType == "clockOut") {
      if (!record)
        throw new Error("Clock in first");
      if (record && record.clock_out)
        throw new Error("Already out");
      record.clock_out = time;
    }

    await AttendanceApi[attendanceType]({
      biometric_id,
      attended_date,
      time,
    });

    updateCached(ApiEndpoints.listTodayAttendances,attendances);
    displayAttendanceRecords({attendances});

    await Swal.fire({
      icon: 'success',
      title: 'Attendance Added',
      text: 'Successfully recorded attendance data',
    });
    await createNotification({
      type: "attendance-added-manually",
      message: `Successfully recored attendance data manually`,
      data: {biometric_id,attended_date,time},
    });
  } catch (e) {
    const error = e.message;
    let errorTitle = "Adding Attendance Failed";
    let errorMessage = "Something went wrong...";
    if (error.indexOf("Already in") > -1) {
      errorTitle = "Already Clocked In";
      errorMessage = "Employee attendance record already clocked in today.";
    } else if (error.indexOf("Already out") > -1) {
      errorTitle = "Already Clocked Out";
      errorMessage = "Employee attendance record already clocked out today.";
    } else if (error.indexOf("Clock in first") > -1) {
      errorTitle = "Clock In First";
      errorMessage = "Employee attendance record is not yet clocked in for today.";
    }

    await Swal.fire({
      icon: 'error',
      title: errorTitle,
      text: errorMessage,
    });
  }
}

if (userPermissions.includes(CONSTANTS.PERMISSION.MANAGE_ATTENDANCES)) {
  document.querySelector('.manual-att-btn').addEventListener('click', () => {
      const employees = getCached(ApiEndpoints.listEmployees);
      modalWrapper.insertAdjacentHTML("beforeend", `
          <div id="att-modal" class="backdrop-blur-md fixed inset-0 bg-opacity-50 flex items-center justify-center p-4" style="z-index:999;">
            <div class="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[95vh]" style="position: relative; z-index: 100;">

              <!-- Header -->
              <div class="sticky top-0 bg-white border-b border-gray-100 px-8 py-6 rounded-t-3xl">
                <div class="flex justify-between items-center">
                  <h2 class="text-2xl font-semibold text-gray-800">Manual Attendance Entry</h2>
                  <button id="close-manual-att-modal" class="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors cursor-pointer">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                    </svg>
                  </button>
                </div>
              </div>

            <div id="form-container" class="px-8 py-6 space-y-8">
              <form id="att-form" class="space-y-6" data-type="employee">
                <div class="space-y-3">
                  <label class="text-sm font-medium text-gray-700">
                    Biometric ID
                  </label>
                  <div class="relative">
                    <input 
                      type="hidden"
                      name="biometric_id"
                      required
                    />
                    <input 
                      type="hidden"
                      name="employee_id"
                      required
                    />
                    <input
                      id="selectEmployeeInput"
                      type="text"
                      placeholder="Select Employee"
                      class="w-full px-3 py-2 border rounded-lg focus:ring-2 border border-gray-200 focus:ring-blue-500 outline-none"/>
                    <div id="employee-list" class="hidden overflow-y-auto max-h-[40vh] flex flex-col rounded-b-3xl shadow-xl w-full bg-white absolute px-2 py-4">
                      ${Object.values(employees).map(employee => {
                        const name = `${employee.last_name}, ${employee.first_name} ${employee.middle_name ? employee.middle_name[0].toUpperCase() + "." : ""} (BIO ID: ${employee.biometric_id ?? "[NONE]"})`;
                        return `<button data-employee-id="${employee.id}" data-employee-name="${name}" data-biometric-id="${employee.biometric_id}" type="button" class="hover:bg-gray-100 text-sm cursor-pointer w-full grid grid-cols-3 items-center px-4 py-2 rounded-lg">
                          <div class="text-left">
                            <p class="font-bold !text-md">${name}</p>
                            <p class="text-gray-600">${employee.phone_no}</p>
                            ${employee.email ? `<p class="text-gray-600">${employee.email}</p>` : ""}
                          </div>
                          <div>
                            ${employee.jobs.position}
                          </div>
                          <div>
                            Joined At: <span>${new Date(employee.jobs.appointment_date * 1000).toLocaleDateString("en-US", {year:"numeric",month:"short",day:"numeric"})}</span>
                          </div>
                        </button>`;
                      })}
                    </div>
                  </div>
                </div>

                <div class="space-y-3">
                  <label class="text-sm font-medium text-gray-700">
                    Attendance Type
                  </label>
                  <div class="flex gap-6 items-center">
                    <label class="flex items-center gap-2">
                      <input type="radio" name="att-type" value="clockIn" >
                      Time In
                    </label>
                    <label class="flex items-center gap-2">
                      <input type="radio" name="att-type" value="clockOut">
                      Time Out
                    </label>
                  </div>
                </div>
                <div class="hidden flex flex-col gap-y-2" id="attendance-status">
                  <div class="flex flex-col gap-y-1">
                    <div class="flex justify-between text-sm" id="department-schedule">
                      <p>
                        <span class="font-bold">
                          <span class="department-name bg-red-100 text-red-600">Department Name</span>:
                        </span> 
                        <span class="border-b-2 border-red-600 clock-in-time">09:00</span>
                        to
                        <span class="border-b-2 border-red-600 clock-out-time">18:00</span>
                      </p>
                      <p>
                        <span class="font-bold">Grace Period:</span> <span class="grace-period">${simpleTimeConverter(CONSTANTS.ATTENDANCE_GRACE_PERIOD)}</span>
                      </p>
                    </div>
                    <div class="text-sm">
                      <span class="font-semibold">Dayoffs:</span>
                      <span class="dayoffs">Monday, Tuesday</span>
                    </div>
                  </div>
                  <p class="current-status text-sm font-medium text-gray-700"></p>
                </div>
                <button
                  type="submit"
                  class="disabled:bg-gray-100 disabled:text-gray-600 disabled:shadow w-full bg-green-500 text-white py-2 rounded-lg font-semibold hover:bg-green-600 transition cursor-pointer">
                  Submit
                </button>
              </form>
            </div>

            </div>
          </div>
      `);
      const departments = getCached(ApiEndpoints.listDepartments);
      let employee,department;
      const employeeList = document.querySelector("#employee-list");
      const attendanceStatus = document.querySelector("#attendance-status");
      const selectEmployeeInput = document.querySelector("#selectEmployeeInput");

      function getAttendanceStatus(type,department) {
        const currentDateTime = new Date();
        const timeSeconds = currentDateTime.getHours() * 60 * 60 + currentDateTime.getMinutes() * 60;
        const gracePeriod = CONSTANTS.ATTENDANCE_GRACE_PERIOD;
        if (type == "clockIn") {
          if (timeSeconds - department.clock_in > gracePeriod)
            return "LATE";
          else 
            return "PRESENT";
        } else if (type == "clockOut") {
          const outDiff = timeSeconds - department.clock_out;
          if (outDiff > gracePeriod)
             return "OVERTIME";
          else if (outDiff < -gracePeriod)
             return "UNDERTIME";   
        }
      }

      function updateCurrentStatus(attendanceType, department) {
        const AttendanceStatusColor = { 
          "PRESENT": "green",
          "LATE": "yellow",
          "OVERTIME": "lime",
          "UNDERTIME": "orange",
        };
        const currStatus = getAttendanceStatus(attendanceType,department);
        const statusColor = AttendanceStatusColor[currStatus];
        attendanceStatus.querySelector(".current-status").innerHTML = currStatus ? 
            `Attendance Status: <span class="current-status px-2 py-1 text-xs rounded-full text-${statusColor}-600 bg-${statusColor}-100">${currStatus[0] + currStatus.slice(1).toUpperCase()}</span>`: "";
      }

      selectEmployeeInput.addEventListener("click", function() { 
        employeeList.classList.remove("hidden");
      });
      
      for (const btn of employeeList.querySelectorAll("button")) {
        btn.addEventListener("click", function() {
          employee = employees[btn.dataset.employeeId];
          department = departments[employee.jobs.department_id];
          selectEmployeeInput.value = btn.dataset.employeeName; 
          attendanceStatus.classList.remove("hidden");
          attendanceStatus.querySelector(".department-name").textContent = department.name;
          attendanceStatus.querySelector(".clock-in-time").textContent = formatTime(department.clock_in);
          attendanceStatus.querySelector(".clock-out-time").textContent = formatTime(department.clock_out);
          const daynames = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
          const dayOfTheWeek = (new Date()).getDay();
          document.querySelector("#attendance-status .dayoffs").textContent = department.dayoffs.map(d => daynames[d]).join(", ");
          document.querySelector("#form-container input[name='biometric_id']").value = btn.dataset.biometricId; 
          document.querySelector("#form-container input[name='employee_id']").value = btn.dataset.employeeId; 
          document.querySelector("#form-container button[type='submit']").toggleAttribute("disabled",department.dayoffs.includes(dayOfTheWeek));
          const attendanceType = document.querySelector("#form-container input[name='att-type']:checked")?.value;
          updateCurrentStatus(attendanceType,department); 
        });
      }
      document.querySelector("#att-modal").addEventListener("click", function(e) {
        if (e.target != selectEmployeeInput)
          employeeList.classList.add("hidden");
      });
      for (const radio of document.querySelectorAll("#form-container input[name='att-type']")) {
        radio.addEventListener("click", function() {
          if (department)
            updateCurrentStatus(this.value,department); 
        });
      }
      document.querySelector("#att-form").addEventListener("submit",handleSubmitAttendance);
      attachCloseListener();
  });
} else
  document.querySelector('.manual-att-btn').classList.add("hidden");

function attachCloseListener() {
    const closeButton = document.getElementById('close-manual-att-modal');
    const modal = document.getElementById('att-modal');

    if (closeButton && modal) {
        closeButton.addEventListener('click', () => {
            modal.remove(); 
        });
    }
}

  await init();
});
