import os, sys, subprocess, time, urllib.request, tempfile, pathlib
from playwright.sync_api import sync_playwright, expect

os.chdir(pathlib.Path(__file__).resolve().parents[1])
path = pathlib.Path("test-results")
path.mkdir(exist_ok=True)
server = None


def run():
    global server
    server = subprocess.Popen(
        ["node", "server.js"],
        env=dict(
            os.environ,
            PORT="3345",
            GEMINI_API_KEY="",
            GROQ_API_KEY="",
            AI_API_KEY="",
            RESEND_API_KEY="",
            DB_PATH="",
            RAILWAY_ENVIRONMENT_ID="test",
            RAILWAY_VOLUME_MOUNT_PATH=tmp,
        ),
    )
    for _ in range(60):
        try:
            if urllib.request.urlopen(url + "/health").status == 200:
                return
        except:
            time.sleep(0.1)
    raise Exception("Did not start")


url = "http://127.0.0.1:3345"


def button(p, t):
    return p.get_by_role("button", name=t, exact=True)


def click(t):
    button(p, t).click()


def snap(f):
    p.evaluate("document.fonts.ready")
    p.screenshot(path=path / (f + ".png"), full_page=True)
    print(f, p.title())
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")


def end():
    if server and server.poll() == None:
        server.terminate()
        try:
            server.wait(6)
        except:
            server.kill()


with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    run()
    b = pw.chromium.launch(
        executable_path=os.getenv("CHROMIUM_PATH"),
        args=["--no-sandbox", "--disable-gpu"],
    )
    c = b.new_context(
        viewport={"width": 1390, "height": 945},
        permissions=["clipboard-read", "clipboard-write"],
    )
    c.set_default_timeout(3600)
    errors = []

    def trace(p):
        p.on(
            "response",
            lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 else None,
        )
        p.on("pageerror", lambda e: errors.append(e.stack))
        p.on("console", lambda e: print("ERROR", e.text) if e.type == "error" else None)

    c.on("page", trace)
    p = c.new_page()
    try:
        p.goto(url)
        button(p, "Review request").wait_for()
        button(p, "Start guided tour").wait_for()
        snap("home")
        p.set_viewport_size({"width": 320, "height": 705})
        snap("new-mobile")
        click("Skip")
        p.reload()
        button(p, "Review request").wait_for()
        expect(button(p, "Start guided tour")).to_have_count(0)
        click("Design")
        p.get_by_label("Client request").fill("My unsent message")
        click("Guide")
        snap("guide")
        expect(
            p.get_by_role("dialog").get_by_role("button", name="Start guided tour")
        ).to_be_in_viewport()
        click("Start guided tour")
        expect(p.locator(".stepper [aria-current]")).to_have_text("1Review")
        expect(button(p, "Project tools")).to_have_count(0)
        expect(button(p, "Next · Compare")).to_be_in_viewport()
        click("Highlight menu request")
        expect(p.locator("pre.source mark")).to_have_text(
            "It should have a menu and a contact form."
        )
        snap("tour-review")
        click("Next · Compare")
        snap("tour-compare")
        click("Back")
        click("Next · Compare")
        click("Next · Ask client")
        expect(button(p, "Copy choice card link")).to_have_count(0)
        expect(button(p, "Try sample reply")).to_be_in_viewport()
        snap("tour-ask")
        click("Try sample reply")
        p.reload()
        p.get_by_text("Reply applied", exact=True).wait_for()
        click("Next · Brief")
        assert "WhatsApp button" in p.get_by_label("Editable brief").input_value()
        expect(button(p, "Email brief")).to_have_count(0)
        click("Finish tour")
        button(p, "Review request").wait_for()
        assert not p.evaluate("localStorage.getItem('doraha.projects.v2')")
        assert not p.evaluate("sessionStorage.getItem('doraha.practice.v1')")
        click("Design")
        p.get_by_label("Analysis mode").select_option("manual")
        p.get_by_label("Client request").fill("My unsent message")
        click("Guide")
        click("Start guided tour")
        click("Next · Compare")
        click("Exit tour")
        expect(p.get_by_label("Client request")).to_have_value("My unsent message")
        expect(button(p, "Design")).to_have_attribute("aria-pressed", "true")
        expect(p.get_by_label("Analysis mode")).to_have_value("manual")
        click("Website")
        p.get_by_label("Analysis mode").select_option("local")
        print(
            "PASS first-use tour, mobile, session restore, skip, exit and isolated practice"
        )
        p.set_viewport_size({"width": 1390, "height": 945})
        click("Use example")
        click("Review request")
        button(p, "Edit request").wait_for()
        identity = p.url
        click("Edit request")
        area = p.get_by_label("Edit client request")
        area.fill("Hey!")
        click("Save changes")
        expect(p.locator(".request-edit .warn")).to_be_visible()
        click("Cancel")
        click("Edit request")
        revised = "Need a website for a bakery. Include our menu and contact form."
        area.fill(revised)
        click("Save changes")
        expect(p.locator("pre.source")).to_have_text(revised)
        p.reload()
        expect(p.locator("pre.source")).to_have_text(revised)
        assert p.url == identity
        item = p.locator(".reason-wrap").first
        button(item,"Answer").click()
        item.locator("select").select_option("other")
        item.locator("textarea").fill("Phone orders only, staff confirm by SMS")
        for width in [320, 375, 768, 1024, 1440, 844]:
            p.set_viewport_size({"width":width,"height":700})
            assert p.evaluate("document.documentElement.scrollWidth <= innerWidth"),width
        item.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        top=item.bounding_box()["y"]
        button(item,"Save answer").click()
        expect(item.locator("textarea")).to_have_value("Phone orders only, staff confirm by SMS")
        assert abs(item.bounding_box()["y"]-top)<4,(top,item.bounding_box())
        p.reload()
        expect(p.locator(".answer-line")).to_contain_text("Phone orders only")
        click("Projects")
        click("Edit request")
        expect(area).to_have_value(revised)
        click("Cancel")
        click("Projects")
        p.once("dialog", lambda d:d.accept())
        click("Delete")
        expect(button(p,"Delete")).to_have_count(0)
        p.reload()
        click("New brief")
        p.set_viewport_size({"width":1390,"height":945})
        print("PASS guest CRUD, custom reply, scroll stability and six viewport widths")
        click("Use example")
        click("Review request")
        button(p, "Compare").wait_for()
        snap("review")
        click("Review decisions")
        assert p.locator("#decisions").evaluate("(d)=>d.open")
        p.locator("#decisions select").first.select_option(index=1)
        assert p.locator("#decisions").evaluate("(d)=>d.open")
        p.locator("#decisions select").first.select_option(index=0)
        click("Project tools")
        expect(button(p, "Team")).to_have_count(0)
        p.keyboard.press("Escape")
        expect(p.locator("#toolbox")).not_to_be_visible()
        click("Compare")
        snap("compare")
        p.screenshot(path=path / "comparison-doc.png")
        click("Guide")
        p.get_by_role("dialog").get_by_role("button", name="Brief", exact=True).click()
        expect(p.locator(".stepper [aria-current]")).to_have_text("4Brief")
        p.go_back()
        button(p, "Edit estimates").wait_for()
        click("Projects")
        p.get_by_role("button", name="Website for my bakery").click()
        expect(p.locator(".stepper [aria-current]")).to_have_text("2Compare")
        click("Project tools")
        click("Tasks")
        click("Back to Compare")
        saved = p.evaluate("localStorage.getItem('doraha.projects.v2')")
        click("Guide")
        click("Start guided tour")
        click("Ask client")
        click("Try sample reply")
        click("Brief")
        click("Finish tour")
        button(p, "Edit estimates").wait_for()
        assert p.evaluate("localStorage.getItem('doraha.projects.v2')") == saved
        print("PASS project resume, tools and practice isolation")
        click("Ask client")
        click("Copy choice card link")
        link = p.evaluate("navigator.clipboard.readText()")
        assert "#c=" in link
        client = c.new_page()
        client.goto(link)
        client.locator(".fork").first.wait_for()
        for i, g in enumerate(client.locator(".fork").all()):
            g.get_by_role("button").nth(1 if i == 0 else 0).click()
        button(client, "Make my reply code").click()
        button(client, "Copy reply code").click()
        code = client.evaluate("navigator.clipboard.readText()")
        client.close()
        p.bring_to_front()
        p.get_by_placeholder("Paste the client reply code (DR1…)").fill(code)
        click("Apply reply")
        click("Brief")
        assert p.locator(".check").count() >= 2
        a = p.get_by_label("Editable brief")
        assert "WhatsApp button" in a.input_value()
        a.fill(a.input_value() + "\nKEEP THIS EDIT")
        click("Compare")
        click("Brief")
        p.reload()
        assert "KEEP THIS EDIT" in a.input_value()
        p.locator(".check").first.click()
        click("Copy full brief")
        out = p.evaluate("navigator.clipboard.readText()")
        assert all(
            t in out
            for t in [
                "KEEP THIS EDIT",
                "[x]",
                "Questions for the client",
                "Original request",
            ]
        )
        snap("brief")
        click("Project tools")
        click("Changes")
        p.get_by_placeholder("For example", exact=False).fill(
            "Please add a cart and online payment. Add a blog."
        )
        p.get_by_placeholder("Optional rate in ₹ per hour").fill("500")
        click("Compare with brief")

        assert "13,000" in p.locator("main pre").inner_text()
        click("Projects")
        click("New brief")
        p.set_viewport_size({"width": 390, "height": 844})
        button(p, "Review request").wait_for()
        snap("mobile")
        p.get_by_label("Client request").fill(
            "Build a three-page site. No online payment. Launch by 2027-01-15. Include a gallery."
        )
        click("Review request")
        button(p, "Compare").wait_for()
        assert p.url.endswith("Review")
        snap("mobile-review")
        click("Brief")
        assert "No online payment" in a.input_value()
        click("Projects")
        click("New brief")
        button(p, "Review request").wait_for()
        for name in ["Design", "Mobile app", "Other"]:
            click(name)
            click("Use example")
            click("Review request")
            click("Compare")
            assert p.locator(".path").count() == 3
            click("Projects")
            click("New brief")
        p.get_by_label("Analysis mode").select_option("manual")
        click("Use example")
        click("Review request")
        point = p.locator(".point").filter(has_text="Menu").first
        point.locator("summary").click()
        point.locator("select").first.select_option("Confirmed")
        click("Brief")
        assert p.locator(".check").count() == 1
        click("Project tools")
        click("Tasks")
        click("Create tasks from confirmed checklist")
        assert p.get_by_placeholder("What needs doing?").count() == 1
        click("Project tools")
        click("Tracking")
        with p.expect_download() as info:
            click("Export project JSON")
        info.value.save_as(path / "export.json")
        click("Projects")
        p.get_by_text("Import & workspace settings").click()
        p.get_by_label("Import project").set_input_files(path / "export.json")
        button(p, "Brief").wait_for()
        click("Brief")
        assert p.locator(".check").count() == 1
        click("Projects")
        click("New brief")
        field = p.get_by_label("Client request")
        field.fill("Hey!")
        click("Review request")
        expect(p.locator("#msg")).to_contain_text("Add what you want")
        field.fill("I need a mobile app for my salon.")
        expect(button(p, "Mobile app")).to_have_attribute("aria-pressed", "true")
        field.fill(
            "Hey! I need a modern, premium-looking website for my coffee shop. It should have a menu with prices, a photo gallery, customer reviews and a contact form. Customers should be able to order online, but I’m not sure how that should work yet. Maybe we can add table reservations too. I’ll provide the photos and logo. The website should be mobile-friendly and fast. My budget is around ₹15,000 and I need it ASAP, preferably within 10 days. Can you tell me how much it will cost?"
        )
        expect(button(p, "Website")).to_have_attribute("aria-pressed", "true")
        click("Review request")
        p.locator(".fact-line").first.wait_for()
        assert "Hey!" not in p.locator(".facts").inner_text()
        assert p.locator(".reason-row").count() == 3
        assert p.locator(".source").inner_text().startswith("Hey!")
        p.set_viewport_size({"width": 1360, "height": 955})
        snap("coffee")
        p.screenshot(path=path / "coffee-doc.png")
        p.locator(".fact-line").filter(has_text="Menu with prices").click()
        p.locator(".point[open] .quote").click()
        expect(p.locator(".source mark")).to_have_text("menu with prices")
        click("Copy client summary")
        note = p.evaluate("navigator.clipboard.readText()")
        assert "Hey!" not in note and "₹15,000" in note and "10 days" in note
        click("Ask client")
        initial = p.get_by_label("Questions to send").input_value()
        assert len(initial.splitlines()) == 3 and "table reservations" in initial
        p.get_by_label("Questions to send").fill("Which order flow should we use?")
        click("Copy client summary")
        assert "Which order flow" in p.evaluate("navigator.clipboard.readText()")
        p.get_by_label("Questions to send").fill(initial)
        click("Copy choice card link")
        link = p.evaluate("navigator.clipboard.readText()")
        client = c.new_page()
        client.goto(link)
        client.locator(".fork").first.wait_for()
        assert "Visit the shop" not in client.locator("main").inner_text()
        for i, g in enumerate(client.locator(".fork").all()):
            g.get_by_role("button").nth(0 if i != 1 else 1).click()
        button(client, "Make my reply code").click()
        button(client, "Copy reply code").click()
        code = client.evaluate("navigator.clipboard.readText()")
        client.close()
        p.bring_to_front()
        p.get_by_placeholder("Paste the client reply code (DR1…)").fill(code)
        click("Apply reply")
        click("Brief")
        assert "WhatsApp button" in a.input_value()
        assert "Save for later" in a.input_value()
        assert p.locator(".check").filter(has_text="Table reservations").count() == 0
        click("Assign tasks")
        click("Create tasks from confirmed checklist")
        click("Create tasks from confirmed checklist")
        assert p.locator(".work-item").count() == 7
        ordertask = p.locator(".work-item").filter(has_text="Online ordering").first
        ordertask.locator("summary").click()
        ordertask.get_by_label("Assign to").fill("Nina")
        ordertask.get_by_label("Notes for the assignee").fill("Use our test number.")
        ordertask.get_by_label("Due date").fill("2027-01-19")
        ordertask.get_by_label("Progress").select_option("In progress")
        ordertask.get_by_role("button", name="Copy task").click()
        task = p.evaluate("navigator.clipboard.readText()")
        assert all(
            t in task
            for t in [
                "Nina",
                "WhatsApp button",
                "2027-01-19",
                "test number",
                "acceptance check",
                "Source",
            ]
        )
        p.reload()
        p.get_by_label("Filter by assignee").select_option(label="Nina")
        expect(p.locator(".work-item")).to_have_count(1)
        p.locator(".work-item summary").click()
        click("Copy handoff")
        report = p.evaluate("navigator.clipboard.readText()")
        assert "Use our test number." in report
        snap("handoff")
        p.set_viewport_size({"width": 320, "height": 730})
        snap("handoff-mobile")
        p.get_by_label("Progress", exact=True).select_option("Done")
        click("Open brief")
        expect(
            p.locator(".check").filter(has_text="Online ordering").locator("input")
        ).to_be_checked()
        print(
            "PASS coffee shop, client questions, card replies and filtered task handoff"
        )
        click("Projects")
        click("New brief")
        field.fill(
            "Hello team! I need a website for my clinic with appointment booking. We already use Google Calendar. Can it sync? No online payments."
        )
        click("Review request")
        p.locator(".reason-row").first.wait_for()
        expect(p.locator(".facts")).to_contain_text("Already available")
        expect(p.locator(".reason-row").first).to_contain_text(
            "How should we use Google Calendar?"
        )
        p.locator(".reason-row").first.get_by_role("button", name="Answer").click()
        p.get_by_label(
            "Quick answer · How should we use Google Calendar?"
        ).select_option(index=3)
        expect(p.locator(".answer-line")).to_contain_text(
            "Sync availability and bookings"
        )
        click("Brief")
        expect(
            p.locator(".check").filter(has_text="Sync bookings with Google Calendar")
        ).to_have_count(1)
        snap("clinic-brief-small")
        print("PASS quick answers, existing systems and explicit integration scope")
        click("Sign in")
        p.set_viewport_size({"width": 1320, "height": 940})
        p.get_by_label("Email", exact=True).fill("demo@example.test")
        p.get_by_label("Password, 8 or more characters").fill("Test-password1")
        p.get_by_label("Your name (new accounts)").fill("Alex")
        click("Create account")
        button(p, "New brief").wait_for()
        click("New brief")
        click("Guide")
        click("Start guided tour")
        click("Ask client")
        click("Try sample reply")
        click("Brief")
        assert "WhatsApp button" in a.input_value()
        click("Finish tour")
        button(p, "Review request").wait_for()
        assert p.evaluate("fetch('/api/projects').then(r=>r.json())") == []
        click("Use example")
        click("Review request")
        click("Project tools")
        snap("tools")
        click("History")
        p.get_by_role("heading", name="Version history").wait_for()
        p.get_by_text("No earlier versions yet.").wait_for()
        click("Project tools")
        click("Tracking")
        expect(p.get_by_label("Owner", exact=True)).to_be_visible()
        expect(p.get_by_label("Stage", exact=True)).to_be_visible()
        click("Project tools")
        click("Team")
        button(p, "Copy client sign-off link").wait_for()
        p.wait_for_timeout(800)
        click("Copy client sign-off link")
        p.wait_for_timeout(200)
        link = p.evaluate("navigator.clipboard.readText()")
        assert "#s=" in link
        client = c.new_page()
        client.goto(link)
        client.locator(".fork").first.wait_for()
        for g in client.locator(".fork").all():
            g.get_by_role("button").nth(0).click()
        client.get_by_placeholder("Your name (required)").fill("Chetan")
        client.get_by_role("checkbox").check()
        button(client, "Send my answers").click()
        client.get_by_text("Your answers have been sent.").wait_for()
        client.close()
        button(p, "Apply to brief").wait_for()
        click("Apply to brief")
        click("Brief")
        assert "Visit the shop" in a.input_value()
        code = p.evaluate("fetch('/api/me').then(r=>r.json()).then(j=>j.code)")
        team = c.browser.new_context()
        colleague = team.new_page()
        trace(colleague)
        colleague.goto(url + "/#/login")
        colleague.get_by_label("Email", exact=True).fill("teammate@example.test")
        colleague.get_by_label("Password, 8 or more characters").fill("Test-password2")
        colleague.get_by_label("Your name (new accounts)").fill("Riya")
        colleague.get_by_label("Team code (only to join a teammate)").fill(code)
        button(colleague, "Create account").click()
        button(colleague, "New brief").wait_for()
        p.reload()
        click("Assign tasks")
        click("Create tasks from confirmed checklist")
        first = p.locator(".work-item").first
        first.locator("summary").click()
        first.get_by_label("Assign to").select_option("Riya")
        first.get_by_label("Notes for the assignee").fill("Check the staging page.")
        click("Open brief")
        p.wait_for_timeout(800)
        colleague.reload()
        colleague.get_by_role("button", name="Website for my bakery").click()
        button(colleague, "Project tools").click()
        button(colleague, "Tasks").click()
        colleague.get_by_label("Filter by assignee").select_option(label="Riya")
        expect(colleague.locator(".work-item")).to_have_count(1)
        colleague.locator(".work-item summary").click()
        expect(colleague.get_by_label("Notes for the assignee")).to_have_value(
            "Check the staging page."
        )
        team.close()
        print("PASS second team member can open assigned work with its context")
        p.wait_for_timeout(750)
        p.goto("about:blank")
        end()
        run()
        p.goto(url + "/#/projects")
        p.get_by_role("button", name="Website for my bakery", exact=False).wait_for()
        p.get_by_role("button", name="Website for my bakery").click()
        expect(p.locator(".stepper [aria-current]")).to_have_text("4Brief")
        click("Done · Projects")
        click("Activity")
        p.get_by_role("heading", name="Team activity").wait_for()
        print("PASS team tools, resume and activity")
        print("PASS storage across restart")
        print("PASS demo, mobile, client, import/export and account flows")
        assert not errors, errors
    except Exception:
        print("url", p.url, "errors", errors)
        print(p.locator("body").inner_text()[:1100])
        raise
    finally:
        b.close()
        end()
