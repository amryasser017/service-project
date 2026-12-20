import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S2-KAT-14 - Format filter 'Online'
// Technique: EP filter | Data: format=online
// Expected: Every card shows 'Online'
try {
	SB.open('/skills')
	SB.select('select[aria-label="Format"]', 'online')
	SB.expectText(SB.SKILL_CARD, 'Online')
} finally {
	SB.close()
}
