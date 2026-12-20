import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S2-KAT-16 - Query + level filter together
// Technique: EP combined | Data: q=python, level=Beginner
// Expected: Results match both conditions or empty state
try {
	SB.open('/skills')
	SB.type(SB.SEARCH, 'python')
	SB.select('select[aria-label="Level"]', 'beginner')
	SB.expectText('main', SB.apiTotal('/skills?q=python&level=beginner') + ' result')
} finally {
	SB.close()
}
