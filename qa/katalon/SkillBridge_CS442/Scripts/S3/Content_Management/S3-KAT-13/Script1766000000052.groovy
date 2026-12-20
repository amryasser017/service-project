import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S3-KAT-13 - Title of 141 characters
// Technique: BVA max+1 (141) | Data: 'T' x 141
// Expected: Alert 'title: Too big ... <=140 characters'
try {
	SB.openExperienceForm()
	SB.fillExperience(['#t': 'T' * 141])
	SB.clickText('button', 'Publish experience')
	SB.expectText(SB.ERROR, '<=140 characters')
} finally {
	SB.close()
}
